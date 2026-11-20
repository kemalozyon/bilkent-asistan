"""Not hesabının lokal kayıtları: ağırlıklar ve elle girilen notlar (MCP, 2026-11-12).

Bu tool'lar yalnızca lokal depoya yazar ama kullanıcının not hesabını değiştirir; bu yüzden
iki adımlıdır: `prepare` kaydı yapmadan ne değişeceğini (özet + önizleme) kurar, onayı
arayüz (MCP'de elicitation) kullanıcıya sorar, yalnızca "evet" gelirse `apply` yazar.
Model onay veremez. Onay sorulamayan oturumda hiçbir şey yazılmaz.
"""

from __future__ import annotations

import json
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from pydantic import Field, ValidationError

from bilkent_asistan.harness.tools import Level, Tool, ToolContext, ToolError, _error, _validation_details
from bilkent_asistan.services.planning import grade_components
from bilkent_asistan.services.syllabus_weights import Weight, save_weights
from bilkent_asistan.timeutil import to_iso
from bilkent_asistan.tools.read import _Args, _course


class WeightArg(_Args):
    label: str = Field(min_length=1, max_length=120, description="Kalemin adı, syllabus'taki gibi, ör. 'Midterm'.")
    weight: float = Field(gt=0, le=100, description="Toplam nottaki yüzdesi (kalemin tamamı), ör. 30.")
    count: int = Field(1, ge=1, le=50, description="Kalem kaç parçadan oluşuyor (ör. 4 quiz → 4).")


class SaveWeightsArgs(_Args):
    course: str = Field(min_length=1, description="Ders kodu ya da adı, ör. 'CTIS 365'.")
    weights: list[WeightArg] = Field(min_length=1, max_length=30,
                                     description="Değerlendirme kalemlerinin TAM listesi; eskisinin yerine geçer.")
    source_file: str = Field("", max_length=200,
                             description="Ağırlıkların okunduğu dosyanın adı (get_syllabus_text'in 'file'ı), varsa.")


class SetScoreArgs(_Args):
    course: str = Field(min_length=1, description="Ders kodu ya da adı, ör. 'CTIS 365'.")
    component_index: int = Field(ge=1, description=("Bileşen sırası, 1'den başlar: `bilkent grade` listesindeki "
                                                    "[n] (kayıtlı ağırlıkların sırası)."))
    score: float = Field(ge=0, le=100, description="Puan, yüzde (0–100).")


@dataclass(frozen=True)
class PendingWrite:
    summary: str                   # kullanıcıya onay için gösterilen Türkçe metin
    preview: dict[str, Any]
    apply: Callable[[], dict[str, Any]]


@dataclass(frozen=True)
class WriteTool:
    name: str
    description: str
    params: type[_Args]
    prepare: Callable[[ToolContext, Any], PendingWrite]
    level: Level = Level.WRITE

    def schema(self) -> dict[str, Any]:
        return Tool(self.name, self.description, self.params, handler=lambda c, a: {}, level=self.level).schema()

    def plan(self, raw_args: str | None, ctx: ToolContext) -> PendingWrite | dict[str, Any]:
        """Argümanları Registry ile aynı biçimde doğrular; hata dict'i ya da bekleyen yazma döner."""
        try:
            args = json.loads(raw_args) if raw_args and raw_args.strip() else {}
            if not isinstance(args, dict):
                return _error("invalid_arguments", "argümanlar bir JSON nesnesi olmalı")
            parsed = self.params.model_validate(args)
        except json.JSONDecodeError:
            return _error("invalid_arguments", "argümanlar geçerli JSON değil")
        except ValidationError as exc:
            return _error("invalid_arguments", "argümanlar şemaya uymuyor", details=_validation_details(exc))
        try:
            return self.prepare(ctx, parsed)
        except ToolError as exc:
            return _error(exc.code, exc.message, **exc.extra)


def _required_course(ctx: ToolContext, text: str) -> Any:
    ref = _course(ctx, text)
    assert ref is not None  # min_length=1
    return ref


def prepare_save_weights(ctx: ToolContext, args: SaveWeightsArgs) -> PendingWrite:
    ref = _required_course(ctx, args.course)
    weights = [Weight(w.label.strip(), round(w.weight, 2), w.count) for w in args.weights]
    total = round(sum(w.weight for w in weights), 2)
    current, source = grade_components(ctx.store.conn, ref.id)
    lines = [f"{ref.label}: not hesabının ağırlıkları değişecek (şu an: {source}).", "Yeni ağırlıklar:"]
    lines += [f"  [{i}] {w.label}{f' ×{w.count}' if w.count > 1 else ''} — %{w.weight:g}"
              for i, w in enumerate(weights, 1)]
    lines.append(f"  toplam %{total:g}" + ("" if abs(total - 100) <= 1 else "  ⚠ 100 değil"))
    lines.append("Elle girilen notlar sırayla eşleşir; sıra değişirse etiketi tutmayanlar yok sayılır.")
    preview = {"course": ref.label, "current_source": source, "current_count": len(current), "total": total,
               "weights": [{"label": w.label, "weight": w.weight, "count": w.count} for w in weights]}

    def apply() -> dict[str, Any]:
        with ctx.store.transaction():
            save_weights(ctx.store.conn, ref.id, weights, method="model",
                         source_file=args.source_file.strip() or None, at=to_iso(ctx.clock()))
        return {"saved": preview}

    return PendingWrite("\n".join(lines), preview, apply)


def prepare_set_score(ctx: ToolContext, args: SetScoreArgs) -> PendingWrite:
    ref = _required_course(ctx, args.course)
    comps, source = grade_components(ctx.store.conn, ref.id)
    if not comps:
        raise ToolError("no_weights", "bu dersin ağırlıkları yok; önce save_grade_weights ya da STARS syllabus'ı")
    if args.component_index > len(comps):
        raise ToolError("component_not_found", f"[{args.component_index}] yok; dersin {len(comps)} bileşeni var",
                        components=[c["label"] or c["type"] for c in comps])
    c = comps[args.component_index - 1]
    label = c["label"] or c["type"]
    old = ctx.store.conn.execute(
        "SELECT score, label FROM manual_scores WHERE course_id = ? AND component_ord = ?",
        (ref.id, c["ord"])).fetchone()
    old_score = float(old["score"]) if old and old["label"] == label else None
    summary = (f"{ref.label}: [{args.component_index}] {label} (ağırlık %{float(c['weight']):g}, kaynak: {source}) "
               f"için elle not {args.score:g}/100 girilecek"
               + (f" (önceki: {old_score:g})." if old_score is not None else "."))
    preview = {"course": ref.label, "component_index": args.component_index, "component": label,
               "weight": float(c["weight"]), "score": args.score, "previous_score": old_score}

    def apply() -> dict[str, Any]:
        with ctx.store.transaction():
            ctx.store.conn.execute(
                """INSERT INTO manual_scores(course_id, component_ord, label, score, set_at) VALUES (?, ?, ?, ?, ?)
                   ON CONFLICT(course_id, component_ord) DO UPDATE SET label = excluded.label,
                   score = excluded.score, set_at = excluded.set_at""",
                (ref.id, c["ord"], label, args.score, to_iso(ctx.clock())))
        return {"saved": preview}

    return PendingWrite(summary, preview, apply)


WRITE_TOOLS = (
    WriteTool(
        name="save_grade_weights",
        description=("Bir dersin not hesabı ağırlıklarını kaydeder (lokal depoya YAZAR; STARS'ınkinin yerine geçer). "
                     "Ağırlıkları önce get_syllabus_text / get_syllabus ile oku ve kullanıcıya göster; tam listeyi "
                     "ver. Onayı uygulama kullanıcıya kendisi sorar; sen onay isteme. Sonuç 'outcome': saved ya da "
                     "cancelled (cancelled ise hiçbir şey yazılmadı)."),
        params=SaveWeightsArgs, prepare=prepare_save_weights,
    ),
    WriteTool(
        name="set_grade_score",
        description=("Bir dersin bir not bileşenine elle puan girer (lokal depoya YAZAR), `bilkent grade --set` gibi. "
                     "component_index `bilkent grade` listesindeki [n]'dir. Yalnızca kullanıcı puanı söylediyse "
                     "çağır. Onayı uygulama sorar; sonuç 'outcome': saved ya da cancelled."),
        params=SetScoreArgs, prepare=prepare_set_score,
    ),
)
