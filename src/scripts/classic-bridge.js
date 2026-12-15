// The Classic renderer owns PIXI containers and socket events. Only the GM
// reconciles them. Director settings contain plain data, never PIXI objects.
export function classicBridge(Theatre, addNavigation = actor => Theatre.addToNavBar(actor)) {
    const key = id => "theatre-" + id;
    const actorId = value => value?.startsWith("theatre-") ? value.slice(8) : null;
    const active = () => (Theatre.instance?.portraitDocks ?? []).filter(d => !d.deleting);
    let hadDocks = false;
    function snapshot(saved = []) {
        const ids = active().map(d => actorId(d.imgId));
        // Classic PIXI docks are transient. During startup there may be no
        // live containers yet, even though the world still has a cast.
        if (Theatre.instance?.portraitDocks?.length) hadDocks = true;
        if (!hadDocks) {
            for (const card of saved) ids.push(card.id);
        }
        const focus = actorId(Theatre.instance?.speakingAs);
        return {ids:[...new Set(ids.filter(id => id && game.actors.get(id)))],focus,restoring:!hadDocks};
    }
    async function reconcile(s) {
        const classic = Theatre.instance;
        const wanted = new Set(s.cast.map(c => key(c.id)));
        for (const dock of active()) {
            if (!wanted.has(dock.imgId)) classic.removeInsertById(dock.imgId);
        }
        for (const card of s.cast) {
            const id = key(card.id);
            const actor = game.actors.get(card.id);
            if (!actor) continue;
            if (!classic.getNavItemById(id)) addNavigation(actor);
            // Classic removes a portrait after its exit animation finishes.
            for (let i=0; i<60 && classic.getInsertById(id)?.deleting; i++)
                await new Promise(resolve => setTimeout(resolve, 50));
            const existing = classic.getInsertById(id);
            if (existing?.deleting) throw Error("Classic portrait is still closing. Please retry.");
            if (s.focus === card.id && classic.speakingAs !== id) {
                if (existing) {
                    for (let i=0; i<60 && !existing.label; i++)
                        await new Promise(resolve => setTimeout(resolve,50));
                    if (!existing.label) throw Error("Classic portrait has not loaded yet.");
                }
                await classic.activateInsertById(id);
            } else if (!existing) {
                const p = classic._getInsertParamsFromActorId(card.id);
                if (p) await classic.injectRightPortrait(p.src,p.name,id,p.optalign,
                    classic._getInitialEmotionSetFromInsertParams(p));
            }
        }

    }
    return {snapshot,reconcile};
}
