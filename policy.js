if (!window.foodnatiLoginPrivacyReady) {
window.foodnatiLoginPrivacyReady=true;
(function () {
  'use strict';
  let page, opened = false, bodyOverflow, rootOverflow;
  const sections = [
  [
    "I. Introduction and scope",
    "Foodnati is operated by Cezonal Solutions Pvt Ltd. This policy explains how we process delivery partner information."
  ],
  [
    "II. Information we collect",
    "We process your name, mobile number, residential address, profile photo, vehicle details, driving licence, registration certificate, identity details and bank details as applicable to onboarding."
  ],
  [
    "III. DigiLocker verification",
    "With your authorization, we may connect to DigiLocker to verify identity and eligible documents. Information received is used for onboarding, verification and fraud prevention. DigiLocker is subject to its own terms and privacy policy."
  ],
  [
    "IV. Mobile number and OTP",
    "Your mobile number and OTP are used to authenticate your account. Never share your OTP with anyone."
  ],
  [
    "V. Location and background tracking",
    "With your permission, location is used for duty availability, order assignment, route guidance and delivery tracking. During an accepted delivery, location may be collected even when the app is in the background or the screen is locked. Delivery tracking ends when the delivery is completed; online-duty location may continue while you remain online."
  ],
  [
    "VI. Camera and documents",
    "Camera and photo access may be used to submit identity, profile and vehicle documents. Provide only the information requested."
  ],
  [
    "VII. Bank details and earnings",
    "Bank account details, IFSC, delivery records and earnings information are used to administer partner payments and resolve payment disputes."
  ],
  [
    "VIII. Order information",
    "We process pickup and delivery details, order status, distance, timestamps and delivery confirmation for fulfilment, earnings and dispute resolution."
  ],
  [
    "IX. Information sharing",
    "Necessary information may be shared with customers, restaurants and providers of authentication, mapping, hosting, verification, notifications and payments, or disclosed as required by law."
  ],
  [
    "X. Device permissions and storage",
    "The app may store session information and preferences locally and use notification tokens for order alerts. Permissions can be managed in device settings; disabling them may limit duty features."
  ],
  [
    "XI. Security and retention",
    "We aim to protect personal information and retain it only as needed for operations, verification, disputes and applicable legal obligations."
  ],
  [
    "XII. Your rights and account deletion",
    "Contact support to request access, correction, deletion or withdrawal of consent where applicable. Identity verification and legally required retention may apply."
  ],
  [
    "XIII. Changes to this policy",
    "Updated policies will be made available in the application."
  ],
  [
    "XIV. Contact us",
    "For privacy questions or requests, contact Foodnati using the details below."
  ]
];
  function init() {
    if (page) return;
    if (!document.getElementById('fnLoginPrivacyFredoka')) {
      const font = document.createElement('link'); font.id='fnLoginPrivacyFredoka'; font.rel='stylesheet'; font.href='https://fonts.googleapis.com/css2?family=Fredoka:wght@700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'; document.head.appendChild(font);
    }
    const style=document.createElement('style'); style.id='fnLoginPrivacyStyles'; style.textContent=`
      #fnLoginPrivacyPage{position:fixed;inset:0;width:100%;height:100dvh;z-index:2147483647;background:#fff;color:#25252b;display:flex;flex-direction:column;font-family:'Plus Jakarta Sans',Arial,sans-serif;overflow:hidden;visibility:hidden;transform:translateY(100%);transition:transform .28s ease,visibility .28s;overscroll-behavior:none}
      #fnLoginPrivacyPage.fnLoginPrivacyOpen{visibility:visible;transform:translateY(0)}
      #fnLoginPrivacyPage *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
      .fnLoginPrivacyHeader{flex-shrink:0;display:flex;align-items:center;gap:14px;padding:${/Android/i.test(navigator.userAgent) ? "27px" : "calc(44px + env(safe-area-inset-top, 0px) + 12px)"} 16px 16px;border-bottom:1px solid #eee;background:#fff}
      .fnLoginPrivacyBack{width:30px;height:32px;padding:0;border:0;background:transparent;color:#141419;font-size:19px;cursor:pointer}
      .fnLoginPrivacyTitle{font-size:16px;font-weight:600;margin:0}
      ${/Android/i.test(navigator.userAgent) ? ` .fnLoginPrivacyBack,.fnLoginPrivacyTitle{transform:translateY(4px)!important} ` : ""}
      .fnLoginPrivacyLayout{display:grid;grid-template-columns:minmax(0,34%) minmax(0,1fr);flex:1;min-height:0;overflow:hidden}.fnLoginPrivacySidebar{overflow-y:auto;overscroll-behavior:contain;border-right:1px solid #e5e5e5;padding:8px 0 24px;min-width:0}.fnLoginPrivacyNav{display:block;width:100%;border:0;border-left:3px solid transparent;background:white;color:#666;text-align:left;font:500 11px/1.55 'Plus Jakarta Sans',sans-serif;padding:10px 8px;overflow-wrap:anywhere;cursor:pointer}.fnLoginPrivacyNav[aria-current=true]{border-left-color:#E82B65;color:#E82B65;background:#fff0f5;font-weight:700}.fnLoginPrivacyContact{font-size:13px;line-height:1.8;overflow-wrap:anywhere}.fnLoginPrivacyContact a{color:#E82B65;text-decoration:none}.fnLoginPrivacyContent{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px 12px calc(32px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}
      .fnLoginPrivacyBrand{font-family:'Fredoka',sans-serif;font-size:30px;font-weight:700;line-height:1.2;color:#E82B65;margin:16px 16px 18px;text-align:left;flex-shrink:0}
      .fnLoginPrivacySection{margin:0 0 26px}.fnLoginPrivacySection h2{font-size:15px;font-weight:800;line-height:1.5;margin:0 0 10px;color:#202124}.fnLoginPrivacySection p{font-size:13px;font-weight:400;line-height:1.75;margin:0;color:#353535;overflow-wrap:anywhere}
      @media(min-width:700px){.fnLoginPrivacyContent{padding-left:32px;padding-right:32px}.fnLoginPrivacySection h2{font-size:21px}.fnLoginPrivacySection p{font-size:16px}}
      @media(prefers-reduced-motion:reduce){#fnLoginPrivacyPage{transition:none}}
    `;document.head.appendChild(style);
    page=document.createElement('section');page.id='fnLoginPrivacyPage';page.inert=true;page.setAttribute('aria-hidden','true');
    page.innerHTML=`<header class="fnLoginPrivacyHeader"><button type="button" class="fnLoginPrivacyBack" aria-label="Back"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button><h1 class="fnLoginPrivacyTitle">Privacy Policy</h1></header><div class="fnLoginPrivacyBrand">Foodnati</div><div class="fnLoginPrivacyLayout"><nav class="fnLoginPrivacySidebar" aria-label="Policy sections"></nav><main class="fnLoginPrivacyContent"></main></div>`;
    const content=page.querySelector('.fnLoginPrivacyContent');
    const sidebar=page.querySelector('.fnLoginPrivacySidebar');
    const nodes=[], buttons=[];
    function activate(index){buttons.forEach((button,i)=>button.setAttribute('aria-current',String(i===index)));const button=buttons[index];if(button){const top=button.offsetTop-sidebar.offsetTop;if(top<sidebar.scrollTop||top+button.offsetHeight>sidebar.scrollTop+sidebar.clientHeight)sidebar.scrollTop=Math.max(0,top-40);}}
    for(const [title,body] of sections){
      const index=nodes.length, section=document.createElement('section');section.className='fnLoginPrivacySection';
      const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=body;section.append(h,p);content.append(section);nodes.push(section);
      const button=document.createElement('button');button.type='button';button.className='fnLoginPrivacyNav';button.textContent=title;sidebar.append(button);buttons.push(button);
      button.addEventListener('click',()=>{content.scrollTo({top:section.getBoundingClientRect().top-content.getBoundingClientRect().top+content.scrollTop-12,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});activate(index);});
    }
    const contact=document.createElement('div');contact.className='fnLoginPrivacyContact';contact.innerHTML='<p><strong>Foodnati · Cezonal Solutions Pvt Ltd</strong><br><a href="mailto:hr@cezonalsolutions.com">hr@cezonalsolutions.com</a><br>2nd Floor, Opposite VMAX,<br>Tanuku, West Godavari,<br>Andhra Pradesh, India </p>';nodes[nodes.length-1].append(contact);
    content.addEventListener('scroll',()=>{let index=0;const top=content.getBoundingClientRect().top+30;nodes.forEach((node,i)=>{if(node.getBoundingClientRect().top<=top)index=i;});if(content.scrollHeight-content.scrollTop-content.clientHeight<3)index=nodes.length-1;activate(index);},{passive:true});
    activate(0);
    document.body.appendChild(page);page.querySelector('.fnLoginPrivacyBack').addEventListener('click',close);
    let start=null;
    page.addEventListener('touchstart',e=>{start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
    page.addEventListener('touchcancel',()=>{start=null;},{passive:true});
    page.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;const back=dy>75&&dy>Math.abs(dx)*1.5&&e.target.closest("header");start=null;if(back)close();},{passive:true});
    for(const event of ['touchstart','touchmove','touchend','touchcancel','wheel'])page.addEventListener(event,e=>e.stopPropagation(),{passive:true});
  }
  function open(){if(!page)init();if(opened)return;opened=true;bodyOverflow=document.body.style.overflow;rootOverflow=document.documentElement.style.overflow;document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden';const login=document.querySelector('.login-page');document.activeElement?.blur();if(login)login.inert=true;page.inert=false;page.style.setProperty("visibility","visible","important");page.style.setProperty("z-index","2147483647","important");page.setAttribute('aria-hidden','false');page.classList.add('fnLoginPrivacyOpen');page.querySelector('.fnLoginPrivacyContent').scrollTop=0;page.querySelector('.fnLoginPrivacySidebar').scrollTop=0;page.querySelectorAll('.fnLoginPrivacyNav').forEach((b,i)=>b.setAttribute('aria-current',String(i===0)));}
  function close(){if(!opened)return;opened=false;page.inert=true;page.style.removeProperty("visibility");page.setAttribute('aria-hidden','true');page.classList.remove('fnLoginPrivacyOpen');document.body.style.overflow=bodyOverflow;document.documentElement.style.overflow=rootOverflow;const login=document.querySelector('.login-page');if(login)login.inert=false;}
  window.openFoodnatiLoginPrivacy=open;window.closeFoodnatiLoginPrivacy=close;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

(function () {
  'use strict';
  let page, opened = false, bodyOverflow, rootOverflow;
  const sections = [
  [
    "I. Introduction and scope",
    "These terms govern delivery partner services through Foodnati, operated by Cezonal Solutions Pvt Ltd, subject to applicable law."
  ],
  [
    "II. Registration and eligibility",
    "Provide accurate information and valid documents. Meet applicable age, licensing, vehicle and legal requirements before performing deliveries."
  ],
  [
    "III. DigiLocker verification",
    "Foodnati may connect to DigiLocker with your authorization to verify identity and documents. Account activation is subject to successful verification and approval."
  ],
  [
    "IV. Account security",
    "Use only your own approved partner ID. Do not share OTPs, lend your account or impersonate another partner."
  ],
  [
    "V. Online duty and order acceptance",
    "Go online only when available to deliver safely. Review order details before accepting and promptly report any inability to complete an accepted order."
  ],
  [
    "VI. Pickup and order custody",
    "Check the order reference, package count and visible packaging condition at pickup. Keep accepted orders safe until handed to the authorized recipient. Do not open sealed food packages."
  ],
  [
    "VII. Delivery and customer conduct",
    "Deliver to the correct recipient, follow reasonable delivery instructions and treat customers and restaurant staff respectfully. Never falsely mark an order delivered."
  ],
  [
    "VIII. Missing orders and theft",
    "Immediately report missing, damaged or stolen orders to support. Suspected theft, intentional diversion or serious misconduct may result in temporary account suspension during investigation. Confirmed theft or deliberate misappropriation may result in permanent blocking of the delivery partner ID and lawful further action."
  ],
  [
    "IX. Earnings for missing orders",
    "No delivery earnings will be generated for an order lost or stolen while in your custody where investigation establishes that you are responsible and the delivery was not completed. Disputed cases will be reviewed, and lawful entitlements and unrelated completed-order earnings remain protected."
  ],
  [
    "X. Delivery earnings",
    "Earnings are calculated using applicable delivery rates and eligible completed deliveries. Review earnings records and contact support regarding discrepancies. Rates and payment conditions may be updated prospectively with notice."
  ],
  [
    "XI. Cash and payment handling",
    "Collect only the authorized amount for cash orders, record payment accurately and remit amounts as instructed. Never request customer banking PINs or payment OTPs."
  ],
  [
    "XII. Location and delivery tracking",
    "Enable required location permissions while on duty. During accepted deliveries, tracking may continue in the background or with the screen locked. Do not falsify location or delivery records."
  ],
  [
    "XIII. Road safety",
    "Follow traffic laws, use required safety equipment and never operate the app while riding. Report accidents or unsafe situations promptly."
  ],
  [
    "XIV. Customer privacy",
    "Use customer information only to fulfil the assigned delivery. Do not retain, disclose or misuse customer contact details or addresses."
  ],
  [
    "XV. Cancellation and failed delivery",
    "If delivery cannot be completed, contact support and follow authorized return or resolution instructions. Do not keep or dispose of an order without authorization."
  ],
  [
    "XVI. Account suspension and review",
    "Fraud, theft, repeated serious violations or unsafe conduct may lead to suspension or blocking. Partners may contact support to dispute a decision. Actions remain subject to applicable law."
  ],
  [
    "XVII. Changes to terms",
    "Updated terms will be available in the app and apply prospectively, subject to applicable law."
  ],
  [
    "XVIII. Contact us",
    "For delivery issues, earnings disputes or account assistance, contact Foodnati using the details below."
  ]
];
  function init() {
    if (page) return;
    if (!document.getElementById('fnLoginTermsFredoka')) {
      const font = document.createElement('link'); font.id='fnLoginTermsFredoka'; font.rel='stylesheet'; font.href='https://fonts.googleapis.com/css2?family=Fredoka:wght@700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'; document.head.appendChild(font);
    }
    const style=document.createElement('style'); style.id='fnLoginTermsStyles'; style.textContent=`
      #fnLoginTermsPage{position:fixed;inset:0;width:100%;height:100dvh;z-index:2147483647;background:#fff;color:#25252b;display:flex;flex-direction:column;font-family:'Plus Jakarta Sans',Arial,sans-serif;overflow:hidden;visibility:hidden;transform:translateY(100%);transition:transform .28s ease,visibility .28s;overscroll-behavior:none}
      #fnLoginTermsPage.fnLoginTermsOpen{visibility:visible;transform:translateY(0)}
      #fnLoginTermsPage *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
      .fnLoginTermsHeader{flex-shrink:0;display:flex;align-items:center;gap:14px;padding:${/Android/i.test(navigator.userAgent) ? "27px" : "calc(44px + env(safe-area-inset-top, 0px) + 12px)"} 16px 16px;border-bottom:1px solid #eee;background:#fff}
      .fnLoginTermsBack{width:30px;height:32px;padding:0;border:0;background:transparent;color:#141419;font-size:19px;cursor:pointer}
      .fnLoginTermsTitle{font-size:16px;font-weight:600;margin:0}
      ${/Android/i.test(navigator.userAgent) ? ` .fnLoginTermsBack,.fnLoginTermsTitle{transform:translateY(4px)!important} ` : ""}
      .fnLoginTermsLayout{display:grid;grid-template-columns:minmax(0,34%) minmax(0,1fr);flex:1;min-height:0;overflow:hidden}.fnLoginTermsSidebar{overflow-y:auto;overscroll-behavior:contain;border-right:1px solid #e5e5e5;padding:8px 0 24px;min-width:0}.fnLoginTermsNav{display:block;width:100%;border:0;border-left:3px solid transparent;background:white;color:#666;text-align:left;font:500 11px/1.55 'Plus Jakarta Sans',sans-serif;padding:10px 8px;overflow-wrap:anywhere;cursor:pointer}.fnLoginTermsNav[aria-current=true]{border-left-color:#E82B65;color:#E82B65;background:#fff0f5;font-weight:700}.fnLoginTermsContact{font-size:13px;line-height:1.8;overflow-wrap:anywhere}.fnLoginTermsContact a{color:#E82B65;text-decoration:none}.fnLoginTermsContent{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px 12px calc(32px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}
      .fnLoginTermsBrand{font-family:'Fredoka',sans-serif;font-size:30px;font-weight:700;line-height:1.2;color:#E82B65;margin:16px 16px 18px;text-align:left;flex-shrink:0}
      .fnLoginTermsSection{margin:0 0 26px}.fnLoginTermsSection h2{font-size:15px;font-weight:800;line-height:1.5;margin:0 0 10px;color:#202124}.fnLoginTermsSection p{font-size:13px;font-weight:400;line-height:1.75;margin:0;color:#353535;overflow-wrap:anywhere}
      @media(min-width:700px){.fnLoginTermsContent{padding-left:32px;padding-right:32px}.fnLoginTermsSection h2{font-size:21px}.fnLoginTermsSection p{font-size:16px}}
      @media(prefers-reduced-motion:reduce){#fnLoginTermsPage{transition:none}}
    `;document.head.appendChild(style);
    page=document.createElement('section');page.id='fnLoginTermsPage';page.inert=true;page.setAttribute('aria-hidden','true');
    page.innerHTML=`<header class="fnLoginTermsHeader"><button type="button" class="fnLoginTermsBack" aria-label="Back"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button><h1 class="fnLoginTermsTitle">Terms &amp; Conditions</h1></header><div class="fnLoginTermsBrand">Foodnati</div><div class="fnLoginTermsLayout"><nav class="fnLoginTermsSidebar" aria-label="Policy sections"></nav><main class="fnLoginTermsContent"></main></div>`;
    const content=page.querySelector('.fnLoginTermsContent');
    const sidebar=page.querySelector('.fnLoginTermsSidebar');
    const nodes=[], buttons=[];
    function activate(index){buttons.forEach((button,i)=>button.setAttribute('aria-current',String(i===index)));const button=buttons[index];if(button){const top=button.offsetTop-sidebar.offsetTop;if(top<sidebar.scrollTop||top+button.offsetHeight>sidebar.scrollTop+sidebar.clientHeight)sidebar.scrollTop=Math.max(0,top-40);}}
    for(const [title,body] of sections){
      const index=nodes.length, section=document.createElement('section');section.className='fnLoginTermsSection';
      const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=body;section.append(h,p);content.append(section);nodes.push(section);
      const button=document.createElement('button');button.type='button';button.className='fnLoginTermsNav';button.textContent=title;sidebar.append(button);buttons.push(button);
      button.addEventListener('click',()=>{content.scrollTo({top:section.getBoundingClientRect().top-content.getBoundingClientRect().top+content.scrollTop-12,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});activate(index);});
    }
    const contact=document.createElement('div');contact.className='fnLoginTermsContact';contact.innerHTML='<p><strong>Foodnati · Cezonal Solutions Pvt Ltd</strong><br><a href="mailto:hr@cezonalsolutions.com">hr@cezonalsolutions.com</a><br>2nd Floor, Opposite VMAX,<br>Tanuku, West Godavari,<br>Andhra Pradesh, India </p>';nodes[nodes.length-1].append(contact);
    content.addEventListener('scroll',()=>{let index=0;const top=content.getBoundingClientRect().top+30;nodes.forEach((node,i)=>{if(node.getBoundingClientRect().top<=top)index=i;});if(content.scrollHeight-content.scrollTop-content.clientHeight<3)index=nodes.length-1;activate(index);},{passive:true});
    activate(0);
    document.body.appendChild(page);page.querySelector('.fnLoginTermsBack').addEventListener('click',close);
    let start=null;
    page.addEventListener('touchstart',e=>{start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
    page.addEventListener('touchcancel',()=>{start=null;},{passive:true});
    page.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;const back=dy>75&&dy>Math.abs(dx)*1.5&&e.target.closest("header");start=null;if(back)close();},{passive:true});
    for(const event of ['touchstart','touchmove','touchend','touchcancel','wheel'])page.addEventListener(event,e=>e.stopPropagation(),{passive:true});
  }
  function open(){if(!page)init();if(opened)return;opened=true;bodyOverflow=document.body.style.overflow;rootOverflow=document.documentElement.style.overflow;document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden';const login=document.querySelector('.login-page');document.activeElement?.blur();if(login)login.inert=true;page.inert=false;page.style.setProperty("visibility","visible","important");page.style.setProperty("z-index","2147483647","important");page.setAttribute('aria-hidden','false');page.classList.add('fnLoginTermsOpen');page.querySelector('.fnLoginTermsContent').scrollTop=0;page.querySelector('.fnLoginTermsSidebar').scrollTop=0;page.querySelectorAll('.fnLoginTermsNav').forEach((b,i)=>b.setAttribute('aria-current',String(i===0)));}
  function close(){if(!opened)return;opened=false;page.inert=true;page.style.removeProperty("visibility");page.setAttribute('aria-hidden','true');page.classList.remove('fnLoginTermsOpen');document.body.style.overflow=bodyOverflow;document.documentElement.style.overflow=rootOverflow;const login=document.querySelector('.login-page');if(login)login.inert=false;}
  window.openFoodnatiLoginTerms=open;window.closeFoodnatiLoginTerms=close;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
(function(){
 const style=document.createElement('style');
 style.textContent=`html.fn-login-active body > #fnLoginPrivacyPage.fnLoginPrivacyOpen#fnLoginPrivacyPage,html.fn-login-active body > #fnLoginTermsPage.fnLoginTermsOpen#fnLoginTermsPage{visibility:visible!important;z-index:2147483647!important;pointer-events:auto} #fnLoginPrivacyPage,#fnLoginTermsPage{touch-action:pan-y} #fnLoginPrivacyPage nav,#fnLoginPrivacyPage main,#fnLoginTermsPage nav,#fnLoginTermsPage main{scrollbar-width:none;touch-action:pan-y} #fnLoginPrivacyPage nav::-webkit-scrollbar,#fnLoginPrivacyPage main::-webkit-scrollbar,#fnLoginTermsPage nav::-webkit-scrollbar,#fnLoginTermsPage main::-webkit-scrollbar{display:none}`;
 document.head.append(style);
 document.addEventListener('click',e=>{const a=e.target.closest?.('#fnTermsConditions, #fnPrivacyPolicy');if(!a)return;const open=a.id==='fnTermsConditions'?window.openFoodnatiLoginTerms:window.openFoodnatiLoginPrivacy;if(!open)return;e.preventDefault();e.stopImmediatePropagation();document.activeElement?.blur();open();},true);
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;for(const [id,cls,close] of [['fnLoginPrivacyPage','fnLoginPrivacyOpen',window.closeFoodnatiLoginPrivacy],['fnLoginTermsPage','fnLoginTermsOpen',window.closeFoodnatiLoginTerms]]){if(document.getElementById(id)?.classList.contains(cls)){e.preventDefault();e.stopImmediatePropagation();close();return;}}},true);
})();

}
