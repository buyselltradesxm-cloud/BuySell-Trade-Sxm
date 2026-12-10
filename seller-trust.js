/* Stars and "Trusted seller" on a listing, decided by the admin only
   (rules in supabase/seller-trust.sql). Nobody is asked anything. */
(function(){
  'use strict';
  const tr=(fr,en)=>state.lang==='fr'?fr:en;
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const ready=()=>!!(window.db&&window.SB?.enabled());
  const CHECKS=[
    ['knows_seller','Je connais la personne ou le commerce','I know the person or business'],
    ['phone_checked','Numéro de téléphone vérifié','Phone number confirmed'],
    ['no_complaints','Aucune plainte','No complaints'],
    ['real_history','Compte ancien avec de vraies annonces','Not a new account, real listings']
  ];

  async function rpc(name,args){
    try{const r=await db.rpc(name,args);return r.error?null:r.data;}catch(_){return null;}
  }
  const stars=n=>`<span class="trust-stars" role="img" aria-label="${n}/5">${'★'.repeat(n)}<span class="off">${'★'.repeat(5-n)}</span></span>`;

  // A seller the admin has not judged shows nothing at all.
  async function paint(sellerId){
    const mark=(await rpc('seller_trust',{p_ids:[sellerId]}))?.[0];
    const n=Number(mark?.stars)||0;
    const html=mark&&(n||mark.trusted)
      ?`${n?stars(n):''}${mark.trusted?`<span class="trust-badge">✓ ${tr('Vendeur de confiance','Trusted seller')}</span>`:''}
        <small>${tr('Évalué par Buy Sell Trade SXM','Rated by Buy Sell Trade SXM')}</small>`
      :'';
    document.querySelectorAll(`[data-trust-seller="${sellerId}"]`).forEach(el=>{el.innerHTML=html;});
  }
  // Called from the seller card (listing-detail.js).
  function cardHTML(l){
    if(!UUID.test(l?.sellerId||'')||!ready()) return '';
    setTimeout(()=>paint(l.sellerId),0);
    const edit=isAdminUser()?`<button type="button" class="trust-edit" data-click="openSellerTrust" data-click-args='${dataArgs([l.sellerId,sellerName(l)])}'>${tr('Noter ce vendeur (admin)','Rate this seller (admin)')}</button>`:'';
    return `<div class="seller-trust-line" data-trust-seller="${esc(l.sellerId)}" aria-live="polite"></div>${edit}`;
  }

  const modal=document.createElement('div');
  modal.id='sellerTrustModal';modal.className='modal';
  document.body.append(modal);
  const close=()=>{closeModal(modal.id);modal.innerHTML='';};
  modal.addEventListener('click',event=>{if(event.target===modal||event.target.closest('[data-trust-close]')) close();});
  modal.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close();}});

  async function openSellerTrust(sellerId,name){
    if(!UUID.test(sellerId||'')||!isAdminUser()||!ready()) return;
    const rows=await rpc('admin_seller_mark',{p_seller:sellerId});
    if(!rows){showToast(tr('Impossible de charger. Reconnectez-vous en admin.','Could not load. Sign in as admin again.'));return;}
    const mark=rows[0]||{};
    modal.innerHTML=`<section class="dialog trust-dialog" role="dialog" aria-modal="true" aria-labelledby="trustTitle">
      <div class="dialog-head"><h2 id="trustTitle" tabindex="-1">${esc(name||tr('Vendeur','Seller'))}</h2>
        <button type="button" class="icon-btn" data-trust-close aria-label="${tr('Fermer','Close')}">×</button></div>
      <form class="dialog-body">
        <fieldset><legend>${tr('Vos critères (privés)','Your checks (private)')}</legend>
          ${CHECKS.map(([key,fr,en])=>`<label><input type="checkbox" name="${key}"${mark[key]?' checked':''}> ${tr(fr,en)}</label>`).join('')}
        </fieldset>
        <label>${tr('Étoiles','Stars')}
          <select name="stars">${[0,5,4,3,2,1].map(n=>`<option value="${n||''}"${(mark.stars||0)===n?' selected':''}>${n?'★'.repeat(n)+` (${n}/5)`:tr('Aucune','None')}</option>`).join('')}</select></label>
        <label class="trust-switch"><input type="checkbox" name="trusted"${mark.trusted?' checked':''}> <b>${tr('Vendeur de confiance','Trusted seller')}</b></label>
        <button type="submit" class="primary-btn">${tr('Enregistrer','Save')}</button>
      </form></section>`;
    openModal(modal.id);
    document.getElementById('trustTitle').focus();
    modal.querySelector('form').addEventListener('submit',async event=>{
      event.preventDefault();
      const data=new FormData(event.target),button=event.submitter;
      button.disabled=true;
      const ok=await rpc('admin_save_seller_mark',{p_seller:sellerId,p_stars:Number(data.get('stars'))||null,p_trusted:data.has('trusted'),
        p_knows:data.has('knows_seller'),p_phone:data.has('phone_checked'),p_no_complaints:data.has('no_complaints'),p_history:data.has('real_history')});
      if(!ok){button.disabled=false;showToast(tr('Non enregistré. Reconnectez-vous en admin.','Not saved. Sign in as admin again.'));return;}
      showToast(tr('Enregistré.','Saved.'));
      close();paint(sellerId);
    });
  }

  window.openSellerTrust=openSellerTrust;
  window.SellerTrust={cardHTML};
})();
