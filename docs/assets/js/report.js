/* Three-page material estimation PDF generator. */

function downloadReport(){
  update();
  if($('printReport').disabled)return;
  const profile=selectedProfile(),roof=$('roofing').checked,direct=$('byarea').checked,shape=document.querySelector('[name=shape]:checked').value;
  const val=id=>$(id).value||'Belum ditentukan',colour=currentColor(),material=val('materialType'),finish=val('materialFinish'),bmt=val('materialBmt'),waste=n('waste'),cover=n('cover'),sheet=n('sheet');
  const result=[...document.querySelectorAll('#result dd')].map(x=>x.textContent),total=document.querySelector('.total strong').textContent;
  const recommendation=document.querySelector('.notice p').textContent;
  const area=direct?n('area'):roof?(n('length')+2*n('overL'))*(n('width')+2*n('overW'))/Math.cos(n('pitch')*Math.PI/180):n('wallLength')*n('height')-n('openings');
  const gross=area*(1+waste/100),coverage=cover/1000*sheet,equivalent=Math.ceil(gross/coverage);
  const shapes={
    gable:'Atap Pelana',hip:'Atap Limas',mono:'Atap Miring Satu Sisi',flat:'Atap Datar / Landai'
  };
  const clean=v=>String(v??'-').replace(/®/g,'(R)').replace(/™/g,'(TM)').replace(/²/g,'2').replace(/°/g,' deg').replace(/[–—]/g,'-').replace(/×/g,'x').replace(/[^\x20-\x7e]/g,'-');
  const esc=v=>clean(v).replace(/([\\()])/g,'\\$1');
  const objects=[];
  const reserve=()=>{
    objects.push('');
    return objects.length;
  };
  const set=(id,o)=>objects[id-1]=o;
  const add=o=>{
    const id=reserve();
    set(id,o);
    return id;
  };
  const root=reserve(),pages=reserve(),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'),pageIds=[];
  const resources={
  };
  let stream='',y=0,section='',headerEnd=0;
  const bodyTop=724,bodyBottom=65;
  const ink='0.15 0.15 0.15',muted='0.35 0.35 0.35',teal='0.16 0.16 0.16';
  const txt=(x,yy,size,v,bold=false,col=ink)=>{
    stream+=col+' rg BT /'+(bold?'F2':'F1')+' '+size+' Tf 1 0 0 1 '+x+' '+yy+' Tm ('+esc(v)+') Tj ET\n';
  };
  const rect=(x,yy,w,h,col)=>{
    stream+=col+' rg '+x+' '+yy+' '+w+' '+h+' re f\n';
  };
  const line=(x1,y1,x2,y2)=>{
    stream+='0.87 0.87 0.87 RG 0.6 w '+x1+' '+y1+' m '+x2+' '+y2+' l S\n';
  };
  function wrap(v,max){
    const out=[];
    for(let word of clean(v).split(/\s+/)){
      if(!word)continue;
      while(word.length>max){
        out.push(word.slice(0,max));
        word=word.slice(max);
      }if(!word)continue;
      const i=out.length-1;
      if(i>=0&&out[i].length+word.length+1<=max)out[i]+=' '+word;
      else out.push(word);
    }return out.length?out:['-'];
  }
  function footer(){
    line(36,44,559,44);
    txt(36,29,8,'Estimasi awal | Bukan cutting list, desain struktur atau jumlah pemesanan final.',false,muted);
    txt(523,29,8,String(pageIds.length+1),true,muted);
  }
  function finishPage(){
    if(!stream)return;
    const body=stream.slice(headerEnd),scale=Math.min(1,(bodyTop-bodyBottom)/Math.max(1,bodyTop-y));
    stream=stream.slice(0,headerEnd)+'q '+scale.toFixed(6)+' 0 0 '+scale.toFixed(6)+' 0 '+(bodyTop*(1-scale)).toFixed(6)+' cm\n'+body+'Q\n';
    footer();
    const contents=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
    const xobjects=Object.entries(resources).map(([k,id])=>'/'+k+' '+id+' 0 R').join(' ');
    const page=add('<< /Type /Page /Parent '+pages+' 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 '+f1+' 0 R /F2 '+f2+' 0 R >> /XObject << '+xobjects+' >> >> /Contents '+contents+' 0 R >>');
    pageIds.push(page);
    stream='';
  }
  function page(title){
    finishPage();
    section=title;
    rect(0,746,595,96,teal);
    txt(36,817,10,'COLORBOND | SMART CALCULATOR',true,'1 1 1');
    txt(36,789,22,'Material Estimation Report',true,'1 1 1');
    txt(36,765,11,title,false,'1 1 1');
    txt(470,817,9,new Date().toLocaleDateString('id-ID'),false,'1 1 1');
    headerEnd=stream.length;
    y=bodyTop;
  }
  function ensure(h){
    /* Sections remain intact; fit the entire page body at finishPage. */
  }
  function heading(v){
    txt(36,y-12,12,v,true,teal);
    y-=21;
  }
  function para(v){
    const lines=wrap(v,95);
    for(const t of lines){
      txt(36,y-9,9,t,false,muted);
      y-=12;
    }y-=4;
  }
  function notes(v){
    const ls=wrap(v,94),h=ls.length*12+27;
    rect(36,y-h,523,h,'0.95 0.95 0.95');
    txt(46,y-13,10,'CATATAN',true,teal);
    ls.forEach((t,i)=>txt(46,y-26-i*12,9,t,false,muted));
    y-=h+8;
  }
  function table(rows){
    rect(36,y-19,523,19,teal);
    txt(46,y-13,9,'PARAMETER',true,'1 1 1');
    txt(254,y-13,9,'NILAI / SPESIFIKASI',true,'1 1 1');
    y-=19;
    rows.forEach(([k,v],i)=>{
      const ks=wrap(k,34),vs=wrap(v,49),h=Math.max(20,Math.max(ks.length,vs.length)*11+8);rect(36,y-h,523,h,i%2?'0.98 0.98 0.98':'0.95 0.95 0.95');ks.forEach((t,j)=>txt(46,y-13-j*11,9.5,t));vs.forEach((t,j)=>txt(254,y-13-j*11,9.5,t,true));line(36,y-h,559,y-h);y-=h;
    });
    y-=10;
  }
  // Encode JPEG as an ASCIIHex PDF image stream, so byte offsets remain exact.
  function image(source,key){
    if(!source)return null;
    try{
      const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
      if(!w||!h)return null;
      const scale=Math.min(1,1200/Math.max(w,h)),c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(w*scale));
      c.height=Math.max(1,Math.round(h*scale));
      const ctx=c.getContext('2d');
      ctx.fillStyle='#ffffff';
      ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(source,0,0,c.width,c.height);
      const data=atob(c.toDataURL('image/jpeg',.9).split(',')[1]);
      let hex='';
      for(let i=0;i<data.length;i++)hex+=data.charCodeAt(i).toString(16).padStart(2,'0');
      hex+='>';
      const id=add('<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length '+(hex.length+1)+' >>\nstream\n'+hex+'\nendstream');
      resources[key]=id;
      return {
        key,w:c.width,h:c.height
      };
    }catch(e){
      return null;
    }
  }
  function drawImage(im,x,yy,w,h){
    if(!im){
      rect(x,yy,w,h,'0.95 0.95 0.95');
      txt(x+10,yy+h/2,9,'Gambar belum tersedia',false,muted);
      return;
    }
    const scale=Math.min(w/im.w,h/im.h),iw=im.w*scale,ih=im.h*scale;
    stream+='q '+iw+' 0 0 '+ih+' '+(x+(w-iw)/2)+' '+(yy+(h-ih)/2)+' cm /'+im.key+' Do Q\n';
  }
  renderProductColour();
  const photo=$('profilePhoto'),preview=$('productColourCanvas');
  const original=photo&&!photo.hidden&&photo.complete&&photo.naturalWidth?image(photo,'Original'):null;
  const coloured=colour!=='Belum ditentukan'&&preview&&!preview.hidden?image(preview,'SelectedColour'):null;
  page('01 / Ringkasan kebutuhan material');
  txt(36,y-12,15,profile.name,true);
  y-=28;
  rect(36,y-71,523,71,'1 0.93 0.88');
  txt(49,y-20,10,'TOTAL ESTIMASI MATERIAL',true,teal);
  txt(49,y-49,26,total,true,teal);
  txt(355,y-22,10,'LEMBAR EKUIVALEN',true,teal);
  txt(355,y-48,20,equivalent+' lembar',true,teal);
  y-=82;
  heading('Material dan varian terpilih');
  table([['Jenis material',material],['Kategori sistem profil',profile.cat],['Profil rollformer',profile.name],['Ketebalan logam dasar (BMT)',bmt==='Belum ditentukan'?bmt:bmt+' mm'],['Kelompok warna',finish],['Warna pilihan',colour],['Aplikasi',roof?'Roofing':'Wall Cladding']]);
  heading('Rincian kebutuhan material');
  table([['Luas permukaan efektif',result[0]],['Waste allowance (asumsi)',waste+'%'],['Tambahan material',result[1]],['Total luas kebutuhan',total],['Lebar efektif per lembar',cover+' mm'],['Panjang lembar rencana',sheet+' m'],['Cakupan efektif per lembar',fmt(coverage)+' m2'],['Jumlah lembar ekuivalen',equivalent+' lembar (dibulatkan ke atas)']]);
  notes('Jumlah lembar = total luas kebutuhan / cakupan efektif per lembar, dibulatkan ke atas. Waste adalah asumsi pengguna. Hasil bukan jumlah pemesanan final.');
  page('02 / Detail produk dan visualisasi warna');
  txt(36,y-12,15,profile.name,true);
  y-=27;
  if(coloured){
    drawImage(original,36,y-122,254,116);
    drawImage(coloured,305,y-122,254,116);
    txt(36,y-136,9,'Gambar produk - warna sumber',true);
    txt(305,y-136,9,'Simulasi: '+colour,true);
    y-=150;
  }else{
    drawImage(original,36,y-122,523,116);
    txt(36,y-136,9,original?'Gambar produk - warna sumber':'Gambar profil belum tersedia',true);
    y-=150;
  }
  para('Gambar produk berasal dari aset profil yang digunakan di website. Simulasi warna bukan representasi warna fisik yang terjamin.');
  const al=materialCoat[material]==='Al',sizes=al?(profile.al||[]):profile.bmt||[];
  heading('Tabel spesifikasi teknis profil');
  table([['Nama produk / varian',profile.name],['Kategori',profile.cat],['Lebar efektif',profile.width+' mm'],['Tinggi gelombang / profil',profile.height==null?'Belum ditentukan':profile.height+' mm'],['Lebar lancip (taper)',profile.taper||'Tidak dicantumkan'],['Minimum kemiringan atap',profile.pitch===null?'Tidak berlaku':profile.pitch+' deg'],['Massa pelapis / substrat',al?'Aluminium (perlu konfirmasi)':profile.coat.join(', ')],['BMT referensi katalog',sizes.length?sizes.map(v=>v.toFixed(2)).join(' / ')+' mm':'Belum ditentukan'],['Grade baja',al?'Tidak berlaku':profile.grade||'Belum ditentukan'],['Lebar fisik yang diinput',val('overallWidth')==='Belum ditentukan'?'Belum ditentukan':val('overallWidth')+' mm'],['Panjang lembar terpilih',sheet+' m']]);
  heading('Diagram penampang ilustratif');
  ensure(65);
  stream+='0.73 0.29 0.06 RG 1.8 w ';
  const coords=profilePaths[profile.kind].match(/[MLHV]|[0-9]+/g);
  let x=0,yy=0;
  for(let i=0;i<coords.length;){
    const cmd=coords[i++];
    if(cmd==='M'||cmd==='L'){
      x=+coords[i++];
      yy=+coords[i++];
    }else if(cmd==='H')x=+coords[i++];
    else if(cmd==='V')yy=+coords[i++];
    stream+=(60+x*2.45)+' '+(y-yy*.9)+' '+(cmd==='M'?'m':'l')+' ';
  }stream+='S\n';
  y-=58;
  notes('Skema bukan gambar fabrikasi. Konfirmasi dimensi dengan rollformer. Warna digital merupakan ilustrasi; periksa sampel fisik.');
  page('03 / Parameter proyek dan dasar perhitungan');
  heading('Spesifikasi bangunan');
  const geometry=[['Jenis aplikasi',roof?'Roofing':'Wall Cladding'],['Metode input',direct?'Input luas aktual':'Dimensi bangunan']];
  if(roof){
    geometry.push(['Bentuk atap',shapes[shape]||shape],['Kemiringan atap',n('pitch')+' deg']);
  }if(direct)geometry.push(['Luas permukaan aktual',n('area')+' m2']);
  else if(roof){
    geometry.push(['Panjang bangunan',n('length')+' m'],['Lebar bangunan',n('width')+' m'],['Overstek ujung panjang per sisi',n('overL')+' m'],['Overstek ujung lebar per sisi',n('overW')+' m'],['Panjang termasuk overstek',fmt(n('length')+2*n('overL'))+' m'],['Lebar termasuk overstek',fmt(n('width')+2*n('overW'))+' m']);
  }else{
    geometry.push(['Total panjang dinding',n('wallLength')+' m'],['Tinggi dinding',n('height')+' m'],['Luas pintu dan jendela',n('openings')+' m2'],['Arah pemasangan',document.querySelector('.wallonly select')?.value||'Belum ditentukan']);
  }table(geometry);
  heading('Dasar perhitungan');
  table([['Luas permukaan',direct?'Luas aktual input tanpa koreksi tambahan':roof?'(Panjang + 2 x overstek panjang) x (Lebar + 2 x overstek lebar) / cos(pitch)':'Panjang x tinggi - luas bukaan'],['Tambahan material',fmt(area)+' x '+waste+'% = '+fmt(gross-area)+' m2'],['Total kebutuhan',fmt(area)+' + '+fmt(gross-area)+' = '+fmt(gross)+' m2'],['Cakupan lembar',cover+' / 1000 x '+sheet+' = '+fmt(coverage)+' m2'],['Lembar ekuivalen','Pembulatan ke atas: '+fmt(gross)+' / '+fmt(coverage)+' = '+equivalent+' lembar']]);
  heading('Technical recommendation');
  para(recommendation);
  notes('Konfirmasi spesifikasi profil, kompatibilitas material, BMT, warna, sambungan, panjang produksi dan layout. Waste bukan standar resmi.');
  para('Referensi produk: '+profile.url);
  para('Technical Specifier: https://colorbond.id/contact-us');
  finishPage();
  set(root,'<< /Type /Catalog /Pages '+pages+' 0 R >>');
  set(pages,'<< /Type /Pages /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] /Count '+pageIds.length+' >>');
  let pdf='%PDF-1.4\n',offsets=[0];
  objects.forEach((o,i)=>{
    offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n';
  });
  const xref=pdf.length;
  pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root '+root+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  const url=URL.createObjectURL(new Blob([pdf],{
    type:'application/pdf'
  })),a=document.createElement('a');
  a.href=url;
  a.download='COLORBOND-Material-Estimation-'+profile.name.replace(/[^a-zA-Z0-9]+/g,'-').replace(/-+$/,'')+'.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('printReport').addEventListener('click',downloadReport);
update();
