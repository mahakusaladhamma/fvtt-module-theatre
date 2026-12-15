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
