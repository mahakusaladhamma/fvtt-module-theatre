import test from "node:test";
import assert from "node:assert/strict";
import { initial,createDirector,render } from "../src/scripts/director.js";

function scene() {
    const actors = [{id:"1",name:"Guest",img:"one.webp",flags:{theatre:{baseinsert:"alpha.png",name:"Host"}}},{id:"2",name:"Visitor",img:"two.webp"}];
    actors.get = id => actors.find(a => a.id === id);
    globalThis.game = {user:{isGM:true},actors};
    let state = structuredClone(initial);
    const read = () => state;
    return {read,api:createDirector(read,async next => { state = JSON.parse(JSON.stringify(next)); })};
}
test("GM queue, transparent image and private labels",async () => {
    const {api,read} = scene();
    await Promise.all([api.stageActor("Guest"),api.stageActor("1"),api.stageActor("Visitor")]);
    assert.equal(read().cast.length,2);
    assert.equal(read().cast[0].image,"alpha.png");
    assert.doesNotMatch(JSON.stringify(read()),/Guest|Host/);
    await api.setNamesVisible(true);
    assert.equal(read().cast[0].label,"Host");
    await api.speak("Guest",{text:"Hello",revealName:false});
    assert.equal(read().cast[0].label,undefined);
    await api.setNamesVisible(false);
    assert.doesNotMatch(JSON.stringify(read()),/Visitor|Guest|Host/);
});
test("permissions, recovery and mode pairs",async () => {
    const {api,read} = scene();
    game.user.isGM = false;
    await assert.rejects(api.stageActor("1"));
    game.user.isGM = true;
    await assert.rejects(api.setMode("unknown"));
    await assert.rejects(api.speak("missing",{text:"Hello"}));
    await api.setMode("profile");
    await api.setDialogueVisible(true);
    assert.equal(read().mode,"profile-dialogue");
    await api.focusActor("2");
    await api.unstageActor("2");
    assert.equal(read().focus,null);
    await api.setMode("cinematic");
    await api.setDialogueVisible(true);
    assert.equal(read().mode,"visual-novel");
    await api.clearCast();
    assert.deepEqual(read().cast,[]);
});

test("each layout renders the correct speakers, text and portrait styles", async () => {
    const {api,read} = scene();
    const node = () => ({
        children:[],style:{setProperty(k,v){this[k]=v;}},
        append(child){this.children.push(child);},replaceChildren(){this.children=[];}
    });
    globalThis.document = {body:{classList:{toggle(){}}},createElement:node};
    const root = node();
    const all = n => [n,...n.children.flatMap(all)];
    const by = cls => all(root).filter(n => n.className === cls);
    await api.setAppearance({theme:"Gothic",zoom:120});
    await api.setAppearance({zoom:999,crop:true},"1");
    await api.speak("Guest",{text:"Hello"});
    await api.speak("Visitor",{text:"<b>Welcome</b>"});
    for (const [mode,count] of [["profile",0],["cinematic",0],["profile-dialogue",2],["visual-novel",1]]) {
        await api.setMode(mode);
        render(root,read());
        assert.equal(by("speech").length,count);
        assert.equal(by("art").length,2);
        assert.equal(by("name").length,0);
        assert.equal(by("role dim")[0].style["--zoom"],2.5);
        assert.equal(by("role")[0].style["--zoom"],1.2);
    }
    assert.equal(by("words")[0].textContent,"<b>Welcome</b>");
    await api.setAppearance(null,"Guest");
    await api.setVisible(false);
    render(root,read());
    assert.equal(root.children.length,0);
    await api.setVisible(true);
    await api.clearDialogue();
    render(root,read());
    assert.equal(by("speech").length,0);
    assert.equal(by("role dim")[0].style["--zoom"],1.2);
    await api.setMode("classic");
    render(root,read());
    assert.equal(root.children.length,0);
});

test("rejected writes do not leave a partial stage",async () => {
    const {api,read} = scene();
    await assert.rejects(api.setAppearance({background:"invalid"}));
    assert.deepEqual(read(),initial);
    await api.stageActor("1");
    api.getPresentation().cast.pop();
    assert.equal(read().cast.length,1);
});

import { classicBridge } from "../src/scripts/classic-bridge.js";

function connected() {
    scene();
    let state = structuredClone(initial);
    const calls = [];
    const dock = id => ({imgId:"theatre-"+id,label:{}});
    const classic = {
        speakingAs:"theatre-2", portraitDocks:[dock("1"),dock("2")],
        getNavItemById: () => true,
        getInsertById(id) { return this.portraitDocks.find(d=>d.imgId===id); },
        removeInsertById(id) { calls.push("remove "+id); this.portraitDocks = this.portraitDocks.filter(d=>d.imgId!==id); },
        _getInsertParamsFromActorId(id) { return {src:id+".png"}; },
        _getInitialEmotionSetFromInsertParams() { return {}; },
        injectRightPortrait(src,name,id) { calls.push("add "+id); this.portraitDocks.push(dock(id.slice(8))); },
        activateInsertById(id) { this.speakingAs = id; calls.push("focus "+id); }
    };
    const bridge = classicBridge({instance:classic});
    const api = createDirector(()=>state,async s=>{state=structuredClone(s);},bridge);
    return {api,classic,calls};
}

test("Classic actors survive all four switches without duplicate enters",async () => {
    const {api,calls} = connected();
    for (const mode of ["cinematic","visual-novel","profile","profile-dialogue","classic"]) {
        await api.setMode(mode);
        assert.deepEqual(api.getPresentation().cast.map(c=>c.id),["1","2"]);
        assert.equal(api.getPresentation().focus,"2");
    }
    assert.deepEqual(calls,[]);
});

test("one toolbar adds, focuses and clears in Classic, then reconciles changes",async () => {
    const {api,classic,calls} = connected();
    await api.clearCast();
    await api.stageActor("1");
    await api.stageActor("1");
    await api.focusActor("1");
    assert.equal(api.getPresentation().mode,"classic");
    assert.deepEqual(calls,["remove theatre-1","remove theatre-2","add theatre-1","focus theatre-1"]);
    await api.setMode("profile");
    await api.unstageActor("1");
    await api.stageActor("2");
    await api.setMode("classic");
    assert.deepEqual(classic.portraitDocks.map(d=>d.imgId),["theatre-2"]);
});

test("departing and replayed docks cannot duplicate the directed cast",async () => {
    const {classic,api} = connected();
    classic.portraitDocks[1].deleting = true;
    classic.portraitDocks.push({...classic.portraitDocks[0]});
    await api.setDialogueVisible(true);
    assert.deepEqual(api.getPresentation().cast.map(c=>c.id),["1"]);
});

import { actorContext, bindDropZone } from "../src/scripts/interaction.js";

test("v13 and v14 context entries use the correct row and signature", () => {
    const actors = new Map([["1",{id:"1"}]]);
    const row = {dataset:{entryId:"1"}};
    const staged = new Set();
    const theatre = {isActorStaged:a=>staged.has(a),addToNavBar:a=>staged.add(a),removeFromNavBar:a=>staged.delete(a)};
    const [add,remove] = actorContext(14,theatre,actors);
    assert.deepEqual(Object.keys(add).sort(),["icon","label","onClick","visible"]);
    assert.ok(add.visible(row));
    add.onClick({},row);
    assert.ok(remove.visible(row));
    remove.onClick({},row);
    const [old] = actorContext(13,theatre,actors);
    assert.ok(old.condition([row]));
    old.callback([row]);
    assert.ok(!old.condition([row]));
});

test("drop zone handles world actors, duplicates, cancellation and non-GMs", () => {
    function events() {
        const callbacks = {};
        return {
            addEventListener(k,fn) { (callbacks[k] ??= []).push(fn); },
            fire(k,e={}) { callbacks[k].forEach(fn=>fn(e)); }
        };
    }
    const host = events(), zone = events(), classes = new Set();
    zone.classList = {add:c=>classes.add(c),remove:c=>classes.delete(c)};
    zone.contains = target => target === zone;
    const actors = new Map([["1",{id:"1"}]]);
    globalThis.game = {actors,user:{isGM:true}};
    const added = [];
    bindDropZone(zone,{isActorStaged:a=>added.includes(a.id),stageActor:async id=>added.push(id)},host);
    const row = {dataset:{entryId:"1"},closest:()=>row};
    const e = {target:row,preventDefault(){},stopPropagation(){},
        dataTransfer:{getData:()=>JSON.stringify({type:"Actor",uuid:"Actor.1"})}};
    assert.ok(zone.hidden);
    host.fire("dragstart",e);
    assert.equal(zone.hidden,false);
    zone.fire("dragover",e);
    assert.ok(classes.has("over"));
    host.fire("dragend");
    assert.ok(zone.hidden && !classes.size);
    for(let i=0;i<2;i++) {
        host.fire("dragstart",e);
        host.fire("drop",{...e,target:zone});
        assert.ok(zone.hidden);
    }
    assert.deepEqual(added,["1"]);
    host.fire("dragstart",{...e,dataTransfer:{getData:()=>'{"type":"Item"}'}});
    assert.ok(zone.hidden);
    game.user.isGM = false;
    host.fire("dragstart",e);
    assert.ok(zone.hidden);
});

test("cinematic keeps nodes across focus, moves, exits and interrupted curtain", () => {
    const animations = [];
    const node = () => ({
        children:[],style:{setProperty(k,v){this[k]=v;}},setAttribute(){},
        append(child){child.parent=this;this.children.push(child);},
        remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);},
        insertBefore(child,before){child.remove();this.children.splice(this.children.indexOf(before),0,child);},
        replaceChildren(){this.children=[];},
        getBoundingClientRect(){return {width:90,left:this.parent ? this.parent.children.indexOf(this)*100 : 0};},
        animate(frames,{duration}) {
            const a = {duration,cancel(){this.cancelled=true;}};
            animations.push(a);
            return a;
        }
    });
    globalThis.document = {body:{classList:{toggle(){}}},createElement:node};
    const root = node(), state = {...initial,mode:"cinematic",cast:[{id:"1",image:"a.png"},{id:"2",image:"b.webp"}]};
    render(root,state);
    const row = root.children[0], first = row.children[0];
    render(root,{...state,focus:"2"});
    render(root,state);
    assert.equal(row.children[0],first);
    assert.deepEqual(animations.map(a=>a.duration),[450,450]);
    state.cast.reverse();
    render(root,state);
    assert.equal(animations.filter(a=>a.duration===350).length,2);
    state.cast.pop();
    render(root,state);
    animations.find(a=>a.duration===300).onfinish();
    assert.equal(row.children.length,1);
    render(root,{...state,visible:false});
    const curtain = animations.at(-1);
    assert.equal(curtain.duration,400);
    render(root,state);
    assert.ok(curtain.cancelled && !row.hidden);
    assert.equal(animations.filter(a=>a.duration===450).length,2);
});

test("hidden Classic stage keeps all three saved actors before socket sync", async () => {
    scene();
    game.actors.push({id:"3",name:"Third",img:"three.webp"});
    const instance = {portraitDocks:[]};
    let state = {...initial,visible:false,focus:"2",cast:game.actors.map(a=>({id:a.id,image:a.img}))};
    const api = createDirector(()=>state,async s=>{state=structuredClone(s);},classicBridge({instance}));
    await api.setMode("cinematic");
    assert.equal(state.mode,"cinematic");
    assert.equal(state.visible,false);
    assert.deepEqual(state.cast.map(c=>c.id),["1","2","3"]);
    assert.equal(state.focus,"2");
    await api.setVisible(true);
    assert.equal(state.visible,true);
    assert.equal(state.cast.length,3);
    await api.clearCast();
    assert.equal(state.cast.length,0);
});

test("Classic snapshot does not recover portraits after a live stage was cleared", () => {
    scene();
    const instance = {portraitDocks:[{imgId:"theatre-1"}]};
    const bridge = classicBridge({instance});
    assert.deepEqual(bridge.snapshot().ids,["1"]);
    instance.portraitDocks = [];
    assert.deepEqual(bridge.snapshot([{id:"1"}]).ids,[]);
});

import { install } from "../src/scripts/director.js";
test("hidden stage preview is GM-local, keeps the cast and never writes visibility",async () => {
    scene();
    const hooks = {}, nodes = [];
    globalThis.Hooks = {once:(key,handler)=>{hooks[key]=handler;}};
    globalThis.window = {addEventListener(){}};
    globalThis.Option = class {constructor(text,value){this.value=value;}};
    const node = () => {
        const n = {
            children:[],attributes:{},style:{setProperty(){}},
            classList:{toggle(){},add(){},remove(){}},
            addEventListener(){},setAttribute(key,v){this.attributes[key]=v;},
            append(child){this.children.push(child);},add(child){this.append(child);},
            get firstElementChild(){return this.children[0];},replaceChildren(){this.children=[];}
        };
        nodes.push(n);
        return n;
    };
    globalThis.document = {body:node(),createElement:node};
    game.i18n = {lang:"en"};
    let state = {...initial,visible:false,cast:[{id:"1",image:"hidden.png"}]};
    let writes = 0, onChange;
    game.settings = {
        register:(m,k,s)=>{onChange=s.onChange;},
        get:(m,k)=>k==="direction" ? state : false,
        async set(m,k,value){writes++; state=value;onChange(value);}
    };
    const api={};
    install(api,classicBridge({instance:{portraitDocks:[]}}));
    hooks.init();
    hooks.ready();
    const root=nodes.find(n=>n.id==="theatre-scene");
    const mode=nodes.find(n=>n.attributes["aria-label"]==="Presentation");
    mode.value="visual-novel";
    await mode.onchange();
    assert.equal(state.mode,"visual-novel");
    assert.equal(state.cast.length,1);
    assert.equal(root.children.length,0);
    const count=writes;
    await nodes.find(n=>n.title==="Preview locally").onclick();
    assert.equal(root.children[0].children.length,1);
    assert.equal(writes,count);
    assert.equal(state.visible,false);
    await api.setVisible(true);
    assert.equal(state.visible,true);
    await api.setVisible(false);
    assert.equal(root.children.length,0);
});
