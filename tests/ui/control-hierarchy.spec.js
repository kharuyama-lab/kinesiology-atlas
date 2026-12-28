import {test,expect} from '@playwright/test';

test('same anatomy-control hierarchy across all Focus regions',async({page})=>{
  test.setTimeout(180000);
  await page.goto('http://127.0.0.1:8080/?mode=2&focus=hip');
  await expect(page.locator('#modelStatus')).toHaveText('Ready',{timeout:90000});
  for(const viewport of [{width:1366,height:900},{width:1280,height:800}]){
    await page.setViewportSize(viewport);
    for(const focus of ['scapularGirdle','shoulder','elbow','wristHand','spinal','hip','knee','ankle']){
      await page.locator('[data-focus="'+focus+'"]').click();
      await page.locator('[data-mode="kinesiology"]').click();
      const snapshot=await page.evaluate(()=>{
        const sizes=selector=>[...document.querySelectorAll(selector)]
          .filter(e=>e.getClientRects().length)
          .map(e=>({height:e.getBoundingClientRect().height,width:e.getBoundingClientRect().width,clipped:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1}));
        return {focus:sizes('.focusRow button'),motion:sizes('#motionSection .motionKinds button'),
          anatomy:sizes('.displayControls button'),actions:sizes('#muscleGroups [data-muscle-group]'),help:sizes('.supportLink')};
      });
      expect(snapshot.focus).toHaveLength(8);
      expect(snapshot.anatomy.length).toBeGreaterThan(0);
      for(const item of snapshot.anatomy)expect(item.height).toBe(30);
      for(const item of snapshot.help)expect(item.height).toBeLessThanOrEqual(36);
      const standard=viewport.height<=850?40:44;
      for(const item of [...snapshot.focus,...snapshot.motion,...snapshot.actions])expect(item.height).toBe(standard);
      if(focus==="hip"){
        expect(snapshot.actions).toHaveLength(6);
        const tops=await page.locator("#muscleGroups [data-muscle-group]").evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));
        expect(new Set(tops).size).toBe(1);
      }
      const actionLabels=await page.locator("#muscleGroups [data-muscle-group]").evaluateAll(els=>els.map(b=>[b.querySelector("span")?.textContent,b.querySelector("small")?.textContent]));
      expect(actionLabels.length).toBeGreaterThan(0);
      for(const [jp,en] of actionLabels){expect(jp).toBeTruthy();expect(en).toBeTruthy();}
      for(const group of Object.values(snapshot))for(const item of group)expect(item.clipped).toBe(false);
    }
  }
});
