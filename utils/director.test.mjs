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
