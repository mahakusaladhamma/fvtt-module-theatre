export const defaults = {
    theme:"Neutral", opacity:88, background:"#10151e", textSize:20, portrait:48,
    profileSize:128, zoom:100, x:50, y:100, crop:false, shadow:true
};
const ranges = {
    opacity:[0,100], textSize:[12,42], portrait:[15,70], profileSize:[64,280],
    zoom:[50,250], x:[0,100], y:[0,100]
};
export function normalize(values) {
    const clean = {};
    for (const [k,v] of Object.entries(values)) {
        if (Object.hasOwn(ranges,k) && Number.isFinite(+v)) {
            const [min,max] = ranges[k];
            clean[k] = Math.max(min, Math.min(+v,max));
        } else if (k === "theme" && ["Neutral","Gothic"].includes(v)) clean[k] = v;
        else if (k === "background" && /^#[a-f0-9]{6}$/i.test(v)) clean[k] = v;
        else if (["shadow","crop"].includes(k) && typeof v === "boolean") clean[k] = v;
        else throw Error("Invalid appearance setting: "+k);
    }
    return clean;
}

export function paint(target,values) {
    const a = {...defaults,...values};
    const style = target.style;
    const gothic = a.theme === "Gothic";
    const color = gothic && a.background === defaults.background ? "#260f19" : a.background;
    const alpha = Math.round(a.opacity * 2.55).toString(16).padStart(2,"0");
    style.setProperty("--panel",color+alpha);
    style.setProperty("--accent",gothic ? "#efc98e" : "#c4dcff");
    style.setProperty("--edge",gothic ? "1px solid #af825b" : "none");
    style.setProperty("--size",a.portrait+"vh");
    style.setProperty("--compact",a.profileSize+"px");
    style.setProperty("--fit",a.crop ? "cover" : "contain");
    style.setProperty("--zoom",a.zoom/100);
    style.setProperty("--origin",a.x+"% "+a.y+"%");
    style.setProperty("--shadow",a.shadow ? "drop-shadow(0 5px 8px #0009)" : "none");
    style.fontFamily = gothic ? "Georgia, serif" : "system-ui";
    style.fontSize = a.textSize+"px";
}

export function appearance(api, read) {
    const dialog = document.createElement("dialog");
    dialog.id = "theatre-appearance";
    const form = document.createElement("form");
    dialog.append(form);
    document.body.append(dialog);
    const scope = document.createElement("select");
    scope.add(new Option("Entire cast",""));
    for (const a of game.actors) scope.add(new Option(a.name+" · "+a.id.slice(-4),a.id));
    form.append(scope);
    const grid = document.createElement("div");
    form.append(grid);
    const labels = {
        theme:"Theme",opacity:"Box opacity (%)",background:"Box colour",textSize:"Text (px)",
        portrait:"Portrait (vh)",profileSize:"Profile (px)",zoom:"Zoom (%)",
        x:"Horizontal (%)",y:"Vertical (%)",crop:"Crop to fill",shadow:"Shadow"
    };
    let before;
    function populate() {
        const s = read();
        before = {...defaults,...s.appearance,...s.overrides?.[scope.value]};
        grid.replaceChildren();
        for (const [key,label] of Object.entries(labels)) {
            const row = document.createElement("label");
            row.textContent = label;
            const field = document.createElement(key === "theme" ? "select" : "input");
            field.name = key;
            if (key === "theme") {
                for (const choice of ["Neutral","Gothic"]) field.add(new Option(choice,choice));
            } else if (key in ranges) {
                field.type = "number";
                [field.min,field.max] = ranges[key];
                field.required = true;
            } else if (key === "background") field.type = "color";
            else { field.type = "checkbox"; field.checked = before[key]; }
            field.value = before[key];
            row.append(field);
            grid.append(row);
        }
    }
    scope.onchange = populate;
    populate();
    const save = async values => {
        try {
            await api.setAppearance(values,scope.value || null);
            dialog.close();
        } catch(e) { ui.notifications.warn(e.message); }
    };
    form.onsubmit = e => {
        e.preventDefault();
        const changes = {};
        for (const field of grid.querySelectorAll("input,select")) {
            const v = field.type === "checkbox" ? field.checked : field.type === "number" ? field.valueAsNumber : field.value;
            if (v !== before[field.name]) changes[field.name] = v;
        }
        save(changes);
    };
    for (const name of ["Apply","Reset","Cancel"]) {
        const b = document.createElement("button");
        b.textContent = name;
        b.type = name === "Apply" ? "submit" : "button";
        if (name === "Reset") b.onclick = () => save(null);
        if (name === "Cancel") b.onclick = () => dialog.close();
        form.append(b);
    }
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
}
