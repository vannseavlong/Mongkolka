import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider } from "../../i18n";
import type { NoteContent, Theme } from "../../types";
import { SkinProvider } from "../khmer/skin-context";
import type { SkinId } from "../skins";
import { CovenantLettersPaper } from "./Letters";
import { CovenantNoteBanner, CovenantNoteCard, CovenantNoteRibbon } from "./Note";

const theme: Theme = { bg_color: "#ffffff", text_color: "#111111", accent_color: "#b8893b", font_style: "serif" };

function draw(section: Parameters<typeof createElement>[0], skin: SkinId | null, content?: NoteContent) {
  const props = { theme, content, couple: { names: "A & B" } } as object;
  return renderToStaticMarkup(
    createElement(LanguageProvider, { initialLanguage: "en", children: createElement(SkinProvider, { skin, children: createElement(section, props) }) }),
  );
}

describe("wording the couple did not write", () => {
  it("the note about faith and alcohol appears only on the Covenant template", () => {
    for (const Note of [CovenantNoteCard, CovenantNoteBanner, CovenantNoteRibbon]) {
      assert.match(draw(Note, "covenant"), /Christian faith/);
      for (const skin of [null, "emerald"] as const) assert.equal(draw(Note, skin), "");
    }
  });
  it("the couple's own note shows on every template", () => {
    assert.match(draw(CovenantNoteCard, null, { bodyEn: "Dress warm." }), /Dress warm\./);
  });
  it("the letters end with the alcohol line only on the Covenant template", () => {
    assert.match(draw(CovenantLettersPaper, "covenant"), /does not serve alcohol/);
    assert.doesNotMatch(draw(CovenantLettersPaper, null), /alcohol/);
  });
});
