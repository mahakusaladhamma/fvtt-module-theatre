import { cinematic } from "./cinematic.js";
import { normalize, paint } from "./appearance.js";
import { toolbar } from "./toolbar.js";
export const modes = {
    classic: "Classic", cinematic: "Cinematic", "visual-novel": "Visual Novel",
    profile: "Profile", "profile-dialogue": "Profile Dialogue"
};
export const initial = {mode:"classic", cast:[], focus:null, names:false, visible:true, highlight:true};

function actorFor(ref) {
    const key = ref?.id ?? ref;
    const direct = game.actors.get(key);
    if (direct) return direct;
    const matches = game.actors.filter(a => a.name === key);
    if (matches.length !== 1) throw Error("Actor missing or ambiguous. Select a world actor by ID.");
    return matches[0];
}

function stage(s, ref, classic = false) {
    const actor = actorFor(ref);
    if (!classic && s.mode === "classic") s.mode = "cinematic";
    let card = s.cast.find(c => c.id === actor.id);
    if (!card) {
        card = {id:actor.id, image:actor.flags?.theatre?.baseinsert || actor.img || "icons/svg/mystery-man.svg"};
        s.cast.push(card);
    }
    return card;
}

export function createDirector(read, write, bridge) {
    let queue = Promise.resolve();
    function edit(change) {
        const job = queue.then(async () => {
            if (!game.user.isGM) throw Error("Only a GM can direct Theatre.");
            const s = structuredClone(read());
            const wasClassic = bridge && s.mode === "classic";
            if (wasClassic) {
                const {ids,focus,restoring} = bridge.snapshot(s.cast);
                const previous = s.cast;
                s.cast = [];
                for (const id of ids) {
                    const card = stage(s,id,true);
                    const last = previous.find(c => c.id === id);
                    if (last?.text) Object.assign(card,{text:last.text,reveal:last.reveal});
                }
                s.focus = ids.includes(focus) ? focus : restoring && ids.includes(s.focus) ? s.focus : null;
                s.names = game.settings?.get("theatre","showPortraitNames") ?? s.names;
            }
            change(s);
            for (const card of s.cast) {
                delete card.label;
                if (card.reveal ?? s.names) {
                    const a = game.actors.get(card.id);
                    card.label = a?.flags?.theatre?.name || a?.name || "";
                }
            }
            if (bridge && s.mode === "classic" && game.settings &&
                game.settings.get("theatre","showPortraitNames") !== s.names)
                await game.settings.set("theatre","showPortraitNames",s.names);
            await write(s);
            if (bridge && s.mode === "classic") await bridge.reconcile(s);
        });
        queue = job.catch(() => {});
        return job;
    }
    return {
        setAppearance: (values,ref=null) => edit(s => {
            if (ref == null) {
                s.appearance = values == null ? {} : {...s.appearance,...normalize(values)};
                return;
            }
            const id = actorFor(ref).id;
            s.overrides ??= {};
            if (values == null) delete s.overrides[id];
            else s.overrides[id] = {...s.overrides[id],...normalize(values)};
        }),
        getPresentation: () => structuredClone(read()),
        clearDialogue: () => edit(s => {
            for (const c of s.cast) { delete c.text; delete c.reveal; }
        }),
        setMode: mode => edit(s => {
            if (!Object.hasOwn(modes, mode)) throw Error("Unknown Theatre mode");
            s.mode = mode;
        }),
        setNamesVisible: value => edit(s => {
            s.names = Boolean(value);
            for (const c of s.cast) delete c.reveal;
        }),
        setDialogueVisible: value => edit(s => {
            s.mode = s.mode.startsWith("profile")
                ? (value ? "profile-dialogue" : "profile")
                : (value ? "visual-novel" : "cinematic");
        }),
        setVisible: value => edit(s => { s.visible = Boolean(value); }),
        setHighlight: value => edit(s => { s.highlight = Boolean(value); }),
        focusActor: ref => edit(s => { s.focus = ref == null ? null : stage(s,ref,Boolean(bridge)).id; }),
        unstageActor: ref => edit(s => {
            const id = s.cast.find(c => c.id === ref)?.id ?? actorFor(ref).id;
            s.cast = s.cast.filter(c => c.id !== id);
            if (s.focus === id) s.focus = null;
        }),
        clearCast: () => edit(s => { s.cast = []; s.focus = null; }),
        stageActor: ref => edit(s => { stage(s,ref,Boolean(bridge)); }),
        speak: (ref,{text,revealName}={}) => edit(s => {
            if (typeof text !== "string" || !text.trim()) throw Error("Enter dialogue first.");
            const c = stage(s,ref);
            s.focus = c.id;
            c.text = text;
            c.reveal = typeof revealName === "boolean" ? revealName : null;
        })
    };
}

export function el(parent, tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
}

export function render(root,s) {
    document.body.classList.toggle("theatre-curtain",!s.visible);
    document.body.classList.toggle("theatre-directed", s.mode !== "classic");
    if (cinematic(root,s,el)) return;
    root.replaceChildren();
    if (s.mode === "classic" || !s.visible || !s.cast.length) return;
    const profiles = s.mode.startsWith("profile");
    root.className = profiles ? "profiles" : "wide";
    const row = el(root,"div","cast");
    const apply = (node,c) => paint(node,{...s.appearance,...s.overrides?.[c.id]});
    const talk = (parent,c) => {
        const box = el(parent,"div","speech");
        apply(box,c);
        if (c.label) el(box,"strong","name",c.label);
        el(box,"div","words",c.text);
    };
    for (const c of s.cast) {
        const active = s.focus === c.id;
        const card = el(row,"div", "role" + (s.highlight && s.focus && !active ? " dim" : ""));
        apply(card,c);
        const frame = el(card,"div","frame");
        const img = el(frame,"img","art");
        img.alt = "";
        img.src = c.image;
        if (s.mode === "profile-dialogue" && c.text) talk(card,c);
        else if (s.mode === "visual-novel" && active && c.text) talk(root,c);
        else if (c.label) el(frame,"strong","name",c.label);
    }
}

export function install(api,bridge) {
    let root, refresh;
    const read = () => game.settings.get("theatre","direction");
    let preview = false;
    function draw(s) {
        if (s.visible || !game.user.isGM) preview = false;
        // A local preview must not inject Classic PIXI actors over the socket.
        // Fall back to the stored portraits until Classic has live containers.
        const fallback = preview && s.mode === "classic" && !bridge.snapshot().ids.length;
        if (root) render(root,preview ? {...s,visible:true,mode:fallback ? "cinematic" : s.mode} : s);
        refresh?.(preview);
    }
    Hooks.once("init", () => game.settings.register("theatre","direction", {
        scope:"world", config:false, type:Object, default:initial,
        onChange: draw
    }));
    Hooks.once("ready", () => {
        root = el(document.body,"section","");
        root.id = "theatre-scene";
        root.setAttribute("aria-live","polite");
        Object.assign(api,createDirector(read,async s => {
            await game.settings.set("theatre","direction",s);
            // An unchanged world setting does not necessarily fire onChange.
            draw(s);
        },bridge));
        if (game.user.isGM) {
            api.addToNavBar = actor => api.stageActor(actor);
            api.removeFromNavBar = actor => api.unstageActor(actor);
            api.isActorStaged = actor => read().mode === "classic"
                ? bridge.snapshot(read().cast).ids.includes(actor?.id)
                : read().cast.some(card => card.id === actor?.id);
            api.clearStage = () => api.clearCast();
        }
        if (game.user.isGM) refresh = toolbar(api,read,() => {
            preview = !preview;
            draw(read());
        });
        draw(read());
        document.body.classList.add("theatre-modern-controls");
    });
}
