/* Calculation, profile filters, project slider and colour visualization. */

const $=id=>document.getElementById(id), n=id=>$(id).valueAsNumber, fmt=x=>x.toLocaleString('id-ID',{
  maximumFractionDigits:2,minimumFractionDigits:2
});
function update(){
  const roof=$('roofing').checked,direct=$('byarea').checked,shape=document.querySelector('[name=shape]:checked').value;
  const complex=roof&&shape==='complex';
  $('complexInfo').hidden=!complex;
  $('pitch').disabled=complex;
  document.querySelectorAll('.dimensionfields input, .directfields input').forEach(el=>{
    if(el.id!=='pitch')el.disabled=complex;
  });
  document.querySelector('.notice').classList.toggle('warning',complex||(roof&&!direct&&(shape==='flat'||n('pitch')<5)));
  let a=NaN;
  const valid=(...x)=>x.every(v=>Number.isFinite(v)&&v>=0);
  if(direct){
    a=n('area')
  }else if(roof){
    let l=n('length'),w=n('width'),ol=n('overL'),ow=n('overW'),p=n('pitch');
    if(valid(l,w,ol,ow,p)&&l>0&&w>0&&p<=60)a=(l+2*ol)*(w+2*ow)/Math.cos(p*Math.PI/180)
  }else{
    let l=n('wallLength'),h=n('height'),o=n('openings');
    if(valid(l,h,o)&&l>0&&h>0)a=l*h-o
  }
  const c=n('cover'),s=n('sheet'),w=n('waste'),p=n('pitch'),l=n('length')+2*n('overL'),b=n('width')+2*n('overW'),run=(shape==='gable'?b/2:shape==='hip'?Math.min(l,b)/2:b)/Math.cos(p*Math.PI/180);
  let reason='';
  if(!complex){
    if(!selectedProfile()||!eligible(selectedProfile())||selectedProfile().width===null||(roof&&selectedProfile().pitch===null))reason='Pilih material dan profil yang tersedia terlebih dahulu.';
    if(roof&&direct&&a>900)reason='Luas langsung melebihi 900 m².';
    if(roof&&!direct&&(l>30||b>30||run>12))reason='Dimensi termasuk overstek atau panjang bidang miring melebihi batas simulasi.';
    if(s>12)reason='Panjang lembar melebihi batas simulasi 12 m.';
    if(roof&&(!activePitchRule()||!Number.isFinite(p)||p<activePitchRule().min||p>activePitchRule().max))reason='Kemiringan di luar rentang bentuk atap. Sesuaikan derajat atau pilih Custom / Complex.';
    if(roof&&selectedProfile()&&p<selectedProfile().pitch)reason='Kemiringan di bawah minimum referensi profil terpilih.';
    if($('overallWidth').value&&(!valid(n('overallWidth'))||n('overallWidth')<c))reason='Lebar fisik harus minimal sama dengan lebar efektif.';
  }
  const geometryValid=Number.isFinite(a)&&a>0;
  const context=$('projectContext');
  const shapeNames={
    flat:'Atap Datar / Landai',mono:'Atap Miring Satu Sisi',gable:'Atap Pelana',hip:'Atap Limas',complex:'Custom / Complex'
  };
  context.textContent=(roof?'Roofing · '+shapeNames[shape]+' · '+(complex?'Konsultasi':Number.isFinite(p)?fmt(p)+'°':'Kemiringan belum diisi'):'Wall Cladding · Referensi profil, kelayakan dinding perlu konfirmasi')+' | '+(direct?'Luas aktual langsung':'Dimensi bangunan')+' | '+(geometryValid&&!complex?fmt(a)+' m²':'Luas belum tersedia');
  const use=$('useRun');
  use.hidden=!(roof&&!direct&&!complex&&Number.isFinite(run)&&run>0&&run<=12&&geometryValid&&activePitchRule()&&p>=activePitchRule().min&&p<=activePitchRule().max);
  $('sheetHint').textContent=roof&&!direct&&!complex&&Number.isFinite(run)&&run>0?'Panjang bidang referensi: '+fmt(run)+' m. Panjang lembar tidak otomatis sama dengan panjang bidang; verifikasi sambungan dan layout.':direct?'Panjang lembar diisi manual karena dimensi bidang tidak diketahui.':'Panjang lembar mengikuti layout dinding dan arah pemasangan.';
  const limit=$('limitInfo');
  limit.hidden=!reason;
  limit.replaceChildren();
  if(reason){
    limit.append(document.createTextNode(reason+' '));
    const link=document.createElement('a');
    link.href='#consultation';
    link.textContent='Konsultasikan dengan Technical Specifier ↗';
    limit.append(link);
    if(roof&&(/melebihi|di luar rentang/.test(reason))){
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent='Pilih Custom / Complex';
      btn.onclick=()=>{
        document.querySelector('[name=shape][value=complex]').checked=true;
        syncPitch();
        refreshPitchProfiles();
      };
      limit.append(btn);
    }
  }
  const ok=!complex&&!reason&&valid(a,c,s,w)&&a>0&&c>0&&s>0&&w<=100, total=a*(1+w/100);
  document.querySelector('.total strong').textContent=ok?fmt(total)+' m²':'—';
  document.querySelector('.total p').textContent=ok?'Termasuk waste '+w+'%':complex?'Desain khusus — konsultasi teknis diperlukan.':reason||'Periksa input: dimensi positif, kemiringan 0–60°, waste 0–100%.';
  const rows=document.querySelectorAll('#result dd');
  [ok?fmt(a)+' m²':'—',ok?fmt(total-a)+' m²':'—',ok?Math.ceil(total/(c/1000*s))+' lembar':'—',ok?c+' mm':'—'].forEach((v,i)=>rows[i].textContent=v);
  document.querySelector('#result dt').textContent=roof?'Luas permukaan atap':'Luas efektif dinding';
  document.querySelector('.bar i').style.width=ok?100/(1+w/100)+'%':'0%';
  $('printReport').disabled=!ok;
  document.querySelector('.notice p').textContent=reason|| (complex?'Bentuk atap kompleks tidak dihitung dengan formula standar. Hubungi Technical Specifier untuk estimasi sesuai geometri proyek.':!roof?'Verifikasi profil cladding, arah pemasangan dan bukaan dengan Technical Specifier.':direct?'Luas aktual tidak dikoreksi kemiringan lagi. Pitch digunakan untuk filter profil; panjang bidang dan layout perlu verifikasi.':shape==='flat'||n('pitch')<5?'Kemiringan rendah (indikator umum, bukan batas spesifikasi produk): verifikasi minimum pitch, sambungan dan drainase.':shape==='hip'?'Atap limas memerlukan susunan lembar per bidang dan potongan diagonal.':'Verifikasi minimum roof pitch, panjang lembar dan spesifikasi teknis profil dengan Technical Specifier.');
}
const materialCoat={
  'COLORBOND® XRW':'AZ150','COLORBOND® XPD':'AZ150','COLORBOND® Ultra':'AZ200','COLORBOND® XAL':'Al','COLORBOND® Coolroom':'Z275'
};
const pitchRules={
  flat:{
    min:2,max:5,def:3
  },mono:{
    min:5.1,max:60,def:15
  },gable:{
    min:5.1,max:60,def:25
  },hip:{
    min:5.1,max:60,def:25
  }
};
function activePitchRule(){
  return pitchRules[document.querySelector('[name=shape]:checked').value];
}
function eligible(p){
  if(p.wallOnly&&$('roofing').checked)return false;
  if(!p.coat.includes(materialCoat[$('materialType').value]))return false;
  if(!$('roofing').checked)return true;
  const rule=activePitchRule(),angle=n('pitch');
  return !!rule&&Number.isFinite(angle)&&angle>=rule.min&&angle<=rule.max&&Number.isFinite(p.pitch)&&angle>=p.pitch;
}
function syncPitch(reset=false){
  const rule=activePitchRule(),input=$('pitch');
  if(rule){
    input.min=rule.min;
    input.max=rule.max;
    input.step=.1;
    if(reset&&(n('pitch')<rule.min||n('pitch')>rule.max||!Number.isFinite(n('pitch'))))input.value=rule.def;
    $('pitchHint').textContent='Rentang simulasi: '+rule.min+'–'+rule.max+'°. Profil mengikuti minimum pitch produk.';
  }else{
    $('pitchHint').textContent='Atap kompleks: konsultasi teknis diperlukan.';
  }
}
function selectedProfile(){
  return $('profile').value===''?null:catalog[Number($('profile').value)]||null;
}
function renderGallery(){
  const box=$('filteredGallery');
  box.replaceChildren();
  const seen=new Set();
  catalog.forEach((p,i)=>{
    if(!eligible(p)||p.cat!==$('profileCategory').value||seen.has(p.name.includes('SELECT SEAM® II —')?p.name:p.image||p.name))return;seen.add(p.name.includes('SELECT SEAM® II —')?p.name:p.image||p.name);const tile=document.createElement('button');tile.type='button';tile.className='profile-tile';if(p.image){
      const img=document.createElement('img');img.src=(p.image.startsWith('https://')?p.image:'assets/profiles/'+encodeURIComponent(p.image));img.alt=p.name;tile.append(img);
    }
    const title=document.createElement('strong');title.textContent=p.name.includes('FLEX-LOK')?'LYSAGHT® FLEX-LOK®':p.name;tile.append(title);const detail=document.createElement('small');detail.textContent=(p.name.includes('FLEX-LOK')?'300 / 400 / 500':p.width)+' mm · '+(p.pitch===null?'Wall Cladding':p.pitch+'°')+' · '+p.cat;tile.append(detail);tile.onclick=()=>{
      $('profile').value=String(i);selectProfile();
    };box.append(tile);
  });
  $('profileChoices').hidden=!box.childElementCount;
}
function relatedKey(p){
  return Object.keys(relatedProfileMap).find(k=>p.name.startsWith('LYSAGHT® '+k)&&(p.name==='LYSAGHT® '+k||p.name.charAt(('LYSAGHT® '+k).length)===' '));
}
function renderRelatedProjects(p){
  const section=$('relatedProjects'),track=$('relatedTrack'),note=$('relatedNote'),nav=$('relatedNav');
  track.replaceChildren();
  section.hidden=!p;
  nav.hidden=true;
  if(!p)return;
  const key=relatedKey(p),items=relatedProfileMap[key]||[];
  $('relatedProduct').textContent=p.name;
  note.textContent=items.length?(key==='FLEX-LOK®'?'Referensi penggunaan keluarga FLEX-LOK®; lebar varian yang digunakan pada proyek belum terkonfirmasi.':'Referensi berdasarkan penyebutan profil pada artikel resmi COLORBOND®. Spesifikasi proyek dapat berbeda dari pilihan simulasi Anda.'):'Belum ditemukan artikel resmi yang menyebut profil ini secara spesifik. Jelajahi inspirasi proyek lainnya.';
  for(const [id,detail,kind] of items){
    const [title,path,category,thumbnail]=relatedArticleData[id];
    const a=document.createElement('a');
    a.className='related-card';
    a.href='https://colorbond.id/'+path;
    a.target='_blank';
    a.rel='noopener noreferrer';
    const tag=document.createElement('small');
    tag.className='related-tag';
    tag.textContent=kind==='guide'?'STORIES / EDUKASI':kind==='case-story'?'STORIES / STUDI KASUS':'INSPIRATIONS / '+category.toUpperCase();
    const h=document.createElement('strong');
    h.textContent=title;
    const desc=document.createElement('span');
    desc.textContent=detail;
    const cta=document.createElement('span');
    cta.className='related-cta';
    cta.textContent='Baca artikel ↗';
    const visual=document.createElement('div');
    visual.className='related-thumbnail';
    const fallback=document.createElement('span');
    fallback.className='related-thumbnail-fallback';
    fallback.textContent='Foto artikel belum tersedia';
    visual.append(fallback);
    const img=document.createElement('img');
    img.alt=title;
    img.loading='lazy';
    img.decoding='async';
    img.hidden=true;
    visual.append(img);
    const candidates=[...(thumbnail?[thumbnail]:[]),'assets/projects/'+id+'.webp','assets/projects/'+id+'.jpg','assets/projects/'+id+'.png'];
    let ix=0;
    const next=()=>{
      if(ix<candidates.length){
        img.src=candidates[ix++];
        return;
      }img.hidden=true;
      fallback.hidden=false;
      visual.classList.add('thumbnail-unavailable');
    };
    img.addEventListener('load',()=>{
      fallback.hidden=true;img.hidden=false;visual.classList.remove('thumbnail-unavailable');
    });
    img.addEventListener('error',next);
    next();
    a.append(visual,tag,h,desc,cta);
    track.append(a);
  }
  track.scrollLeft=0;
  nav.hidden=items.length<2;
  track.tabIndex=items.length?0:-1;
}
$('relatedPrev').addEventListener('click',()=>{
  const t=$('relatedTrack');t.scrollBy({
    left:-Math.max(240,t.clientWidth*.8),behavior:'smooth'
  });
});
$('relatedNext').addEventListener('click',()=>{
  const t=$('relatedTrack');t.scrollBy({
    left:Math.max(240,t.clientWidth*.8),behavior:'smooth'
  });
});
function selectProfile(){
  const p=selectedProfile();
  renderRelatedProjects(p);
  $('profilePreview').hidden=!p;
  $('cover').value=p?.width??'';
  $('overallWidth').value='';
  const b=$('materialBmt');
  b.replaceChildren(new Option('Belum ditentukan',''));
  if(!p){
    if(typeof lastOptimaPalette!=='undefined')syncProfilePalette();
    update();
    return;
  }
  const al=materialCoat[$('materialType').value]==='Al';
  const sizes=al?p.al||[]:p.bmt;
  sizes.forEach(v=>b.add(new Option(v.toFixed(2)+' mm',v.toFixed(2))));
  $('profilePath').setAttribute('d',profilePaths[p.kind]);
  $('profileSpec').textContent=p.name;
  const details=$('profileDetails');
  details.replaceChildren();
  if(p.description){
    const desc=document.createElement('p');
    desc.textContent=p.description;
    desc.style.gridColumn='1 / -1';
    details.append(desc);
  }[['Lebar efektif',p.width+' mm'],['Lebar lancip',p.taper||'Tidak dicantumkan'],['Tinggi gelombang',p.height+' mm'],['Kemiringan minimum',p.pitch===null?'Tidak berlaku':p.pitch+'°'],['Massa pelapis / substrat',al?'Aluminium (varian XAL perlu konfirmasi)':p.coat.filter(x=>x!=='Al').join(', ')],['Ketebalan katalog',sizes.map(v=>v.toFixed(2)).join(' / ')+' mm BMT'],['Grade baja',al?'Tidak berlaku untuk aluminium':p.grade],['Panjang lembar','Sesuai pesanan / konfirmasi rollformer'],['Lebar fisik','Sesuai datasheet rollformer']].forEach(([k,v])=>{
    const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;row.append(dt,dd);details.append(row);
  });
  $('profileLink').href=p.url;
  const img=$('profilePhoto');
  img.hidden=true;
  $('profilePhotoCaption').hidden=true;
  img.removeAttribute('src');
  if(p.image){
    img.alt=p.name;
    img.onload=()=>{
      img.hidden=false;
      $('profilePhotoCaption').hidden=false;
      if(typeof lastOptimaPalette!=='undefined')renderProductColour();
    };
    img.onerror=()=>{
      img.hidden=true;
      $('profilePhotoCaption').hidden=true;
      if(typeof lastOptimaPalette!=='undefined')renderProductColour();
    };
    img.src=(p.image.startsWith('https://')?p.image:'assets/profiles/'+encodeURIComponent(p.image));
  }if(typeof lastOptimaPalette!=='undefined')syncProfilePalette();
  update();
}
function populateProfiles(){
  const sel=$('profile');
  sel.replaceChildren(new Option('Pilih produk profil',''));
  catalog.forEach((p,i)=>{
    if(eligible(p)&&p.cat===$('profileCategory').value)sel.add(new Option(p.name,String(i)));
  });
  sel.disabled=sel.options.length===1;
  renderGallery();
  selectProfile();
}
function refreshMaterial(){
  const type=$('materialType').value,coat=materialCoat[type];
  const categories=['Sekrup terlihat','Sekrup tersembunyi','Seaming'].filter(cat=>catalog.some(p=>p.cat===cat&&eligible(p)));
  $('profileCategory').replaceChildren(new Option(categories.length?'Pilih kategori sistem profil':'Belum tersedia',''),...categories.map(v=>new Option(v,v)));
  $('profileCategory').disabled=!categories.length;
  $('materialDimensions').textContent=!coat?'Pilih jenis material untuk melihat profil.':!categories.length?'Tidak ada kandidat profil untuk kombinasi material dan kemiringan saat ini. Sesuaikan pilihan atau hubungi Technical Specifier.':'Material '+coat+' — daftar kandidat berdasarkan katalog dan minimum pitch, bukan persetujuan kombinasi produk. Ketebalan, grade, finishing dan ketersediaan perlu dikonfirmasi.';
  populateProfiles();
}$('profileCategory').addEventListener('change',populateProfiles);
$('profile').addEventListener('change',selectProfile);
$('materialType').addEventListener('change',refreshMaterial);
function refreshPitchProfiles(){
  const old=selectedProfile(),oldCategory=$('profileCategory').value,oldBmt=$('materialBmt').value,oldWidth=$('overallWidth').value,oldFinish=$('materialFinish').value,oldColor=typeof lastOptimaPalette!=='undefined'?currentColor():'';
  syncPitch();
  refreshMaterial();
  if(oldCategory&&Array.from($('profileCategory').options).some(o=>o.value===oldCategory)){
    $('profileCategory').value=oldCategory;
    populateProfiles();
  }if(old&&eligible(old)){
    $('profileCategory').value=old.cat;
    populateProfiles();
    $('profile').value=String(catalog.indexOf(old));
    selectProfile();
    $('materialBmt').value=oldBmt;
    $('overallWidth').value=oldWidth;
    if(typeof lastOptimaPalette!=='undefined'&&Array.from($('materialFinish').options).some(o=>o.value===oldFinish)){
      $('materialFinish').value=oldFinish;
      syncColors();
      Array.from(document.querySelectorAll('[name=color]')).forEach(el=>{
        if(el.value===oldColor)el.checked=true;
      });
      renderProductColour();
    }update();
  }
}document.querySelectorAll('[name=shape]').forEach(el=>el.addEventListener('change',()=>{
  syncPitch(true);refreshPitchProfiles();
}));
$('pitch').addEventListener('input',refreshPitchProfiles);
['roofing','cladding','bydim','byarea'].forEach(id=>$(id).addEventListener('change',refreshPitchProfiles));
syncPitch();
$('useRun').addEventListener('click',()=>{
  const shape=document.querySelector('[name=shape]:checked').value,l=n('length')+2*n('overL'),b=n('width')+2*n('overW'),run=(shape==='gable'?b/2:shape==='hip'?Math.min(l,b)/2:b)/Math.cos(n('pitch')*Math.PI/180);if(Number.isFinite(run)&&run>0&&run<=12){
    $('sheet').value=Math.min(12,Math.ceil(run*100)/100);update();
  }
});
refreshMaterial();
const colorStandard=[["Gull Grey","#C7C9BE"],["Angsana Stone","#B1A697"],["Sonata Blue","#488EB3"],["Off White","#F0EFE8"],["Heritage Red","#791317"],["Armour Grey","#959C96"],["Mist Green","#84A090"],["Cape Charcoal","#292D2A"],["Tobac Brown","#4A362B"],["Caulfield Green","#366D55"]],colorMatte=[["Monument","#292E2A"],["Dune","#BDB3A7"],["Iron","#666C6F"],["Granite","#3E434C"],["Winter","#F9FBF1"]],colorChart=[["Coral Blue","#465F70"],["Bart Red","#96331E"],["Pine Green","#205A35"],["Lazurite Blue","#49639D"],["Fall Red","#9C4024"],["Mintsea Green","#68A594"]];
const optimaStandard=[["Heritage Red","#791317"],["Coral Blue","#465F70"],["Armour Grey","#959C96"],["Bart Red","#96331E"],["Sonata Blue","#488EB3"],["Gull Grey","#C7C9BE"],["Angsana Stone","#B1A697"],["Mist Green","#84A090"],["Off-White","#F0EFE8"]],optimaNonStandard=[["Pine Green","#205A35"],["Lazurite Blue","#49639D"],["Fall Red","#9C4024"],["Caulfield Green","#366D55"],["Mintsea Green","#68A594"],["Tobac Brown","#4A362B"]];
function currentColor(){
  return document.querySelector('[name=color]:checked')?.value||'Belum ditentukan';
}
function syncColors(resetFinish=false){
  const type=$('materialType').value,finish=$('materialFinish'),previous=currentColor(),oldFinish=finish.value,profile=selectedProfile(),mode=profile?.palette||'',cool=type==='COLORBOND® Coolroom',chosen=type!=='Belum ditentukan',ready=chosen&&!!profile,unknown=mode==='unverified';
  if(resetFinish){
    finish.replaceChildren(new Option('Belum ditentukan','Belum ditentukan'));
    if(ready){
      finish.add(new Option(unknown?'Standard — referensi':'Standard','Standard'));
      finish.add(new Option(unknown?'Non-Standard — referensi':'Non-Standard','Non-Standard'));
    }finish.value=ready?(['Standard','Non-Standard'].includes(oldFinish)?oldFinish:'Standard'):'Belum ditentukan';
    finish.disabled=!ready;
  }
  let palette=[],note='',url=profile?.url||'https://colorbond.id/colors/standard';
  if(!chosen)note='Pilih jenis material terlebih dahulu.';
  else if(!profile)note='Pilih kategori dan profil produk untuk melihat pilihan warna.';
  else{
    if(finish.value==='Standard')palette=optimaStandard;
    else if(finish.value==='Non-Standard')palette=optimaNonStandard;
    note=(mode==='optima'?'Palet berdasarkan screenshot katalog profil OPTIMA™. ': 'Palet referensi dari katalog warna OPTIMA™ yang diberikan; belum terkonfirmasi khusus untuk profil ini. ')+ 'Pilihan warna bersifat preferensi desain, bukan jaminan ketersediaan pada '+type+'. Konfirmasi dengan Technical Specifier dan periksa sampel plat asli. '+(finish.value==='Non-Standard'?'Warna non-standard memerlukan konfirmasi khusus.':'');
  }
  const box=$('colorSwatches');
  box.replaceChildren();
  const entries=[['Belum ditentukan','#ffffff'],...palette];
  const selected=entries.some(([name])=>name===previous)?previous:'Belum ditentukan';
  for(const [name,hex] of entries){
    const label=document.createElement('label');
    label.style.setProperty('--sw',hex);
    const input=document.createElement('input');
    input.type='radio';
    input.name='color';
    input.value=name;
    input.dataset.hex=hex;
    input.checked=name===selected;
    const sw=document.createElement('span');
    label.append(input,sw,document.createTextNode(name));
    box.append(label);
  }$('colorNote').textContent=note;
  $('colorReference').href=url;
  $('colorField').hidden=!ready;
  renderProductColour();
}
function renderProductColour(){
  const p=selectedProfile(),wrap=$('productVisualizer'),canvas=$('productColourCanvas'),note=$('visualizerNote'),img=$('profilePhoto'),selected=document.querySelector('[name=color]:checked'),name=selected?.value||'Belum ditentukan';
  wrap.hidden=!p;
  canvas.hidden=true;
  canvas.style.display='none';
  if(!p)return;
  $('visualizerName').textContent=p.name+' — '+(name==='Belum ditentukan'?'Warna asli gambar':name);
  if(!p.image){
    note.textContent='Gambar produk belum tersedia. Diagram penampang tetap tersedia pada detail profil.';
    return;
  }
  if(!img.complete||!img.naturalWidth||img.hidden){
    note.textContent='Gambar produk belum siap atau tidak dapat dimuat.';
    return;
  }
  const size=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*size));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*size));
  const ctx=canvas.getContext('2d',{
    willReadFrequently:true
  });
  if(!ctx){
    note.textContent='Browser tidak mendukung visualizer.';
    return;
  }
  try{
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    if(name!=='Belum ditentukan'&&selected?.dataset.hex){
      const hex=selected.dataset.hex, rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),frame=ctx.getImageData(0,0,canvas.width,canvas.height),d=frame.data,hist=new Uint32Array(256);
      let count=0;
      for(let i=0;i<d.length;i+=4){
        if(d[i+3]<200)continue;
        const l=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
        hist[l]++;
        count++;
      }
      let med=128,total=0;
      for(let k=0;k<256&&count;k++){
        total+=hist[k];
        if(total>=count/2){
          med=k;
          break;
        }
      }for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],delta=(l-med)/Math.max(70,med,255-med);
        for(let k=0;k<3;k++){
          const v=rgb[k];
          d[i+k]=Math.max(0,Math.min(255,Math.round(delta>=0?v+(255-v)*delta*.65:v+v*delta*.85)));
        }
      }ctx.putImageData(frame,0,0);
    }
    canvas.hidden=false;
    canvas.style.display='block';
    note.textContent='Simulasi warna digital pada gambar profil asli. Bentuk dan transparansi dipertahankan; warna layar bukan sampel material aktual.';
  }catch(e){
    canvas.hidden=true;
    canvas.style.display='none';
    note.textContent='Simulasi warna tidak tersedia untuk gambar ini. Lihat gambar produk asli pada detail profil.';
  }
}
$('colorSwatches').addEventListener('change',renderProductColour);
$('materialType').addEventListener('change',()=>syncColors(true));
$('materialFinish').addEventListener('change',()=>syncColors());
syncColors(true);
var lastOptimaPalette=selectedProfile()?.name||'';
function syncProfilePalette(){
  const next=selectedProfile()?.name||'';
  if(next!==lastOptimaPalette){
    lastOptimaPalette=next;
    syncColors(true);
  }
}
document.addEventListener('input',update);
document.addEventListener('change',update);
