import { mkdirSync,writeFileSync,mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compilePack } from "@foundryvtt/foundryvtt-cli";

const commands = {
    "Cinematic": 'setMode("cinematic")',
    "Visual Novel": 'setMode("visual-novel")',
    "Profile": 'setMode("profile")',
    "Profile Dialogue": 'setMode("profile-dialogue")',
    "Classic": 'setMode("classic")',
    "Toggle names": 'setNamesVisible(!t.getPresentation().names)',
    "Toggle visibility": 'setVisible(!t.getPresentation().visible)',
    "Toggle focus effect": 'setHighlight(!t.getPresentation().highlight)',
    "Toggle dialogue": 'setDialogueVisible(!["visual-novel","profile-dialogue"].includes(t.getPresentation().mode))',
    "Clear cast": 'clearCast()',
    "Stage selected": 'stageActor(id)',
    "Remove selected": 'unstageActor(id)',
    "Focus selected": 'focusActor(id)',
    "Speak as selected": 'speak(id,{text})'
};
const src = mkdtempSync(join(tmpdir(),"theatre-"));
let i = 0;
for (const [name,call] of Object.entries(commands)) {
    const _id = "TheatreScene" + String(++i).padStart(4,"0");
    let command = 'const t = game.modules.get("theatre").api;\n';
    if (call.includes("(id")) command += 'const id = canvas.tokens.controlled[0]?.actor?.id; if (!id) return ui.notifications.warn("Select a token first.");\n';
    if (call.startsWith("speak")) command += 'const text = window.prompt("Dialogue"); if (!text?.trim()) return; await t.setDialogueVisible(true);\n';
    command += "await t." + call + ";";
    writeFileSync(join(src,_id+".json"),JSON.stringify({
        _id,_key:"!macros!"+_id,name,type:"script",scope:"global",img:"icons/svg/mystery-man.svg",
        command,folder:null,sort:i,ownership:{default:0},flags:{}
    }));
}
mkdirSync("dist/theatre/packs",{recursive:true});
await compilePack(src,"dist/theatre/packs/theatre-director",{recursive:true});
