import { paint } from "./appearance.js";

const scenes = new WeakMap();
const duration = { enter:450, leave:300, move:350, hide:400 };

function animate(node, frames, ms, done) {
    if (!node.animate || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        done?.();
        return;
    }
    const animation = node.animate(frames,{duration:ms,easing:"ease-out"});
    if (done) animation.onfinish = done;
    return animation;
}

function center(card) {
    const {left,width} = card.getBoundingClientRect();
    return left + width / 2;
}

function removeCard(view, id, item) {
    const {card} = item;
    const rect = card.getBoundingClientRect();
    const parent = view.row.getBoundingClientRect();
    item.entry?.cancel();
    item.move?.cancel();
    Object.assign(card.style,{
        position:"absolute", left:rect.left-parent.left+"px", bottom:"0", width:rect.width+"px"
    });
    card.setAttribute("aria-hidden","true");
    view.cards.delete(id);
    view.leaving.set(id,card);
    animate(card,[{opacity:1},{opacity:0}],duration.leave,() => {
        if (view.leaving.get(id) === card) view.leaving.delete(id);
        card.remove();
    });
}

// Cards stay mounted during focus, label and appearance changes. The GM
// may render the same snapshot twice (world setting callback and local write).
export function cinematic(root,s,el) {
    let view = scenes.get(root);
    const previous = view?.ids ?? [];
    const ids = s.cast.map(c => c.id);
    if (s.mode !== "cinematic") {
        view?.hide?.cancel();
        scenes.set(root,{ids});
        return false;
    }
    if (!view?.row) {
        root.replaceChildren();
        root.className = "wide cinematic";
        view = {row:el(root,"div","cast"), cards:new Map(), leaving:new Map(), ids:previous};
        scenes.set(root,view);
    }
    view.ids = ids;
    if (!s.visible) {
        if (!view.hide && !view.row.hidden) {
            view.hide = animate(root,[{opacity:1},{opacity:0}],duration.hide,() => {
                view.row.hidden = true;
                view.hide = null;
            });
        }
        return true;
    }
    const wasHidden = view.row.hidden;
    view.hide?.cancel();
    view.hide = null;
    view.row.hidden = false;
    const changed = ids.length !== previous.length || ids.some((id,i)=>id !== previous[i]);
    const old = new Map();
    if (changed) {
        for (const [id,{card}] of view.cards) old.set(id,center(card));
    }
    for (const [id,item] of view.cards) {
        if (ids.includes(id)) continue;
        if (wasHidden) { item.card.remove(); view.cards.delete(id); }
        else removeCard(view,id,item);
    }
    for (const [index,c] of s.cast.entries()) {
        let item = view.cards.get(c.id);
        if (!item) {
            view.leaving.get(c.id)?.remove();
            view.leaving.delete(c.id);
            const card = el(view.row,"div","role");
            const frame = el(card,"div","frame");
            const img = el(frame,"img","art");
            img.alt = "";
            item = {card,frame,img};
            view.cards.set(c.id,item);
            if (!previous.includes(c.id)) {
                item.entry = animate(card,[
                    {opacity:0,transform:"translateY(16px)"},
                    {opacity:1,transform:"translateY(0)"}
                ],duration.enter);
            }
        }
        const {card,frame,img} = item;
        if (view.row.children[index] !== card) view.row.insertBefore(card,view.row.children[index]);
        card.className = "role" + (s.highlight && s.focus && s.focus !== c.id ? " dim" : "");
        paint(card,{...s.appearance,...s.overrides?.[c.id]});
        if (item.image !== c.image) { img.src = c.image; item.image = c.image; }
        if (c.label) {
            item.name ??= el(frame,"strong","name");
            item.name.textContent = c.label;
        } else {
            item.name?.remove();
            item.name = null;
        }
    }
    if (changed) {
        for (const [id,item] of view.cards) {
            if (!old.has(id)) continue;
            item.move?.cancel();
            const dx = old.get(id) - center(item.card);
            if (Math.abs(dx) > 0.5) item.move = animate(item.card,
                [{translate:dx+"px 0"},{translate:"0px 0"}],duration.move);
        }
    }
    return true;
}
