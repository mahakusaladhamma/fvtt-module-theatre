function entryId(target) {
    const row = target?.[0] ?? target;
    return row?.dataset?.entryId ?? row?.dataset?.documentId;
}

export function actorContext(generation, theatre, actors) {
    const actor = target => actors.get(entryId(target));
    return ["AddToStage", "RemoveFromStage"].map((action, index) => {
        const label = "Theatre.UI.Config." + action;
        const icon = '<i class="fas fa-theater-masks"></i>';
        const visible = target => {
            const a = actor(target);
            return !!a && Boolean(theatre.isActorStaged(a)) === Boolean(index);
        };
        const run = target => {
            const a = actor(target);
            if (a) return index ? theatre.removeFromNavBar(a) : theatre.addToNavBar(a);
        };
        return generation >= 14
            ? {label, icon, visible, onClick: (_event, target) => run(target)}
            : {name: label, icon, condition: visible, callback: run};
    });
}

function draggedActor(event) {
    const raw = event.dataTransfer?.getData("text/plain");
    if (!raw) return;
    try {
        const data = JSON.parse(raw);
        if (data.type !== "Actor" || data.pack) return null;
        const id = data.uuid ? /^Actor\.([^.]+)$/.exec(data.uuid)?.[1] : data.id;
        return id && game.actors.has(id) ? id : null;
    } catch { return null; }
}

export function bindDropZone(zone, api, host = window) {
    let source;
    const reset = () => {
        source = null;
        zone.hidden = true;
        zone.classList.remove("over");
    };
    reset();
    // In capture phase Foundry may not have populated DataTransfer yet.
    host.addEventListener("dragstart", e => {
        reset();
        if (!game.user.isGM) return;
        const row = e.target.closest?.("[data-entry-id], [data-document-id]");
        if (!row?.closest("#actors, .actors-sidebar, .actor-directory, [data-tab='actors'], [data-document-name='Actor'], .directory-item.actor")) return;
        const id = entryId(row);
        if (!id || !game.actors.has(id)) return;
        source = id;
        zone.hidden = false;
        queueMicrotask(() => { if (e.defaultPrevented && source === id) reset(); });
    }, true);
    host.addEventListener("dragstart", e => {
        if (!game.user.isGM || e.defaultPrevented) return reset();
        const id = draggedActor(e);
        if (id === null) return reset();
        if (id) { source = id; zone.hidden = false; }
    });
    const over = e => {
        if (!source) return;
        e.preventDefault();
        e.stopPropagation();
        zone.classList.add("over");
    };
    zone.addEventListener("dragenter", over);
    zone.addEventListener("dragover", over);
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    host.addEventListener("drop", e => {
        const id = source;
        const inside = zone.contains(e.target);
        reset();
        if (!id || !inside || !game.user.isGM) return;
        e.preventDefault();
        e.stopPropagation();
        const dataId = draggedActor(e);
        if ((dataId !== undefined && dataId !== id) || !game.actors.has(id)) return;
        if (!api.isActorStaged(game.actors.get(id)))
            api.stageActor(id).catch(error => ui.notifications.warn(error.message));
    }, true);
    host.addEventListener("dragend", reset, true);
    host.addEventListener("keydown", e => { if (e.key === "Escape") reset(); }, true);
    host.addEventListener("blur", reset);
}
