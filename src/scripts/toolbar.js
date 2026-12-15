import { bindDropZone } from "./interaction.js";
import { appearance } from "./appearance.js";
import { modes, el } from "./director.js";

export function toolbar(api, read) {
    const bar = el(document.body,"aside","");
    bar.id = "theatre-director";
    const run = fn => Promise.resolve().then(fn).catch(e => ui.notifications.warn(e.message));
    const button = (parent,title,icon,fn) => {
        const b = el(parent,"button","");
        b.type = "button";
        b.title = title;
        b.setAttribute("aria-label",title);
        el(b,"i","fa-solid fa-"+icon);
        b.onclick = () => run(fn);
        return b;
    };
    const tools = el(bar,"div","tools");
    const panel = el(bar,"div","controls");
    const zone = el(bar,"div","drop-actor",game.i18n.lang === "de"
        ? "+ Actor auf die Bühne ziehen" : "+ Drop actor onto stage");
    bindDropZone(zone,api);
    const stage = el(bar,"div","cast-editor");
    stage.hidden = true;
    const toggle = button(tools,"Theatre","masks-theater",() => {
        panel.hidden = !panel.hidden;
        if (panel.hidden) stage.hidden = true;
        refresh();
    });
    tools.append(panel);
    panel.hidden = false;
    const mode = el(panel,"select","");
    mode.setAttribute("aria-label","Presentation");
    for (const [value,name] of Object.entries(modes)) mode.add(new Option(name,value));
    mode.onchange = () => {
        const selected = mode.value;
        return run(async () => {
            await api.setMode(selected);
            if (!read().cast.length) stage.hidden = false;
            refresh();
        });
    };
    const names = button(panel,"Names","signature",() => api.setNamesVisible(!read().names));
    const dialogue = button(panel,"Dialogue","comment",() => api.setDialogueVisible(!hasSpeech()));
    const focus = button(panel,"Highlight speaker","sun",() => api.setHighlight(!read().highlight));
    button(panel,"Stage and speak","users",() => { stage.hidden = !stage.hidden; refresh(); });
    const visible = button(panel,"Visibility","eye",() => api.setVisible(!read().visible));
    button(panel,"Clear cast","broom",() => api.clearCast());
    button(panel,"Settings","gear",() => appearance(api, read));
    const actors = el(stage,"select","");
    actors.setAttribute("aria-label","World actor");
    button(stage,"Stage actor","plus",() => api.stageActor(actors.value));
    button(stage,"Remove actor","minus",() => api.unstageActor(actors.value));
    button(stage,"Focus actor","bullseye",() => api.focusActor(actors.value));
    const line = el(stage,"textarea","");
    line.placeholder = "Dialogue · Ctrl + Enter";
    const say = async () => {
        if (!line.value.trim()) throw Error("Enter dialogue first.");
        if (!hasSpeech()) await api.setDialogueVisible(true);
        await api.speak(actors.value,{text:line.value});
        line.value = "";
    };
    button(stage,"Speak","paper-plane",say);
    bar.onkeydown = e => {
        e.stopPropagation();
        if (e.key === "Escape") stage.hidden = true;
        if (e.target === line && e.key === "Enter" && e.ctrlKey) {
            e.preventDefault();
            run(say);
        }
    };
    function hasSpeech() { return ["visual-novel","profile-dialogue"].includes(read().mode); }
    function refresh() {
        const s = read();
        mode.value = s.mode;
        focus.hidden = s.mode === "classic";
        for (const [b,on] of [[toggle,!panel.hidden],[names,s.names],[dialogue,hasSpeech()],[focus,s.highlight],[visible,s.visible]])
            b.setAttribute("aria-pressed",String(on));
        if (stage.hidden) return;
        const id = actors.value;
        actors.replaceChildren();
        for (const a of [...game.actors].sort((a,b) => a.name.localeCompare(b.name))) {
            const prefix = s.cast.some(c => c.id === a.id) ? "✓ " : "";
            actors.add(new Option(prefix+a.name+" · "+a.id.slice(-4),a.id));
        }
        if (game.actors.has(id)) actors.value = id;
        else if (s.focus || s.cast.length) actors.value = s.focus || s.cast[0].id;
    }
    refresh();
    return refresh;
}
