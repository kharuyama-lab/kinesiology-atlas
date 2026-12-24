import {test,expect} from '@playwright/test';

test('desktop dock expands the actual canvas and restores panel and animation state', async ({page}) => {
 await page.goto('http://127.0.0.1:8080/?qa');
 await expect(page.locator('#modelStatus')).toHaveText('Ready');
 const toggle=page.locator('#desktopPanelToggle'), stage=page.locator('#viewport'), canvas=page.locator('#canvasHost canvas');
 await page.locator('[data-focus="knee"]').click();
 await page.locator('[data-mode="kinesiology"]').click();
 const snap=()=>page.evaluate(()=>window.atlasQA());
 const before=await snap(), canvasNode=await canvas.elementHandle();
 for(const [width,height] of [[1440,900],[1024,768],[768,1000]]){
   await page.setViewportSize({width,height});
   const narrow=(await stage.boundingBox()).width;
   await toggle.click();
   await expect(toggle).toHaveAttribute('aria-expanded','false');
   await expect(page.locator('#sidebar')).toBeHidden();
   await expect(page.locator('.topbar')).toBeHidden();
   await expect.poll(async()=>Math.round((await stage.boundingBox()).width)).toBe(width);
   await expect.poll(async()=>Math.round((await canvas.boundingBox()).width)).toBe(width);
   expect(width-narrow).toBeGreaterThanOrEqual(345);
   const hidden=await snap(); expect(hidden.mode).toBe(before.mode); expect(hidden.focus).toBe(before.focus);expect(hidden.motionValue).toBe(before.motionValue);
   expect(await canvasNode.evaluate(e=>e===document.querySelector('#canvasHost canvas'))).toBeTruthy();
   await toggle.click();
   await expect(toggle).toHaveAttribute('aria-expanded','true');
   await expect(page.locator('#sidebar')).toBeVisible();
   await expect.poll(async()=>Math.round((await stage.boundingBox()).width)).toBe(Math.round(narrow));
 }
 await page.locator('#playMotion').click();
 await expect.poll(async()=>(await snap()).playing).toBeTruthy();
 await toggle.click();
 const angle=(await snap()).motionValue;
 await expect.poll(async()=>(await snap()).motionValue).not.toBe(angle);
 await toggle.click();
 await expect.poll(async()=>(await snap()).playing).toBeTruthy();
 await page.locator('#playMotion').click();
 await page.setViewportSize({width:390,height:844});
 await expect(toggle).toBeHidden();
 await expect(page.locator('#mobilePanel')).toBeVisible();
 const sidebar=page.locator('#sidebar'), wasVisible=await sidebar.isVisible();
 await page.locator('#mobilePanel').click();
 expect(await sidebar.isVisible()).toBe(!wasVisible);
});
