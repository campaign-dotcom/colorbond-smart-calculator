/* Technical consultation summary and clipboard interaction. */

$('copyConsult').addEventListener('click',async()=>{
  update();const roof=$('roofing').checked,shape=document.querySelector('[name=shape]:checked').value;const name=$('contactName').value.trim(),phone=$('contactPhone').value.trim();if(!name){
    $('copyStatus').textContent='Mohon masukkan nama lengkap.';$('contactName').focus();return;
  }if(!/^\+?[0-9\s().-]+$/.test(phone)||phone.replace(/\D/g,'').length<8||phone.replace(/\D/g,'').length>15){
    $('copyStatus').textContent='Mohon masukkan nomor HP / WhatsApp yang valid.';$('contactPhone').focus();return;
  }
  const lines=['Permintaan konsultasi Technical Specifier COLORBOND®','Nama: '+name,'Nomor HP / WhatsApp: '+phone,'Material: '+$('materialType').value,'Finishing: '+$('materialFinish').value,'Warna: '+currentColor(),'BMT (mm): '+($('materialBmt').value||'Belum ditentukan'),'Proyek: '+($('projectName').value.trim()||'-'),'Aplikasi: '+(roof?'Roofing':'Wall cladding'),...(roof?['Bentuk atap: '+shape]:[]), 'Metode: '+($('byarea').checked?'Input luas langsung':'Dimensi bangunan'),'Catatan: '+($('projectNotes').value.trim()||'-')];if(!$('printReport').disabled){
    lines.push('Estimasi awal material: '+document.querySelector('.total strong').textContent,'Profil simulasi: '+$('profile').selectedOptions[0].textContent);
  }else lines.push('Estimasi belum tersedia; memerlukan verifikasi teknis atau input valid.');const summary=lines.join('\n');$('consultPreview').value=summary;$('consultPreview').hidden=false;try{
    await navigator.clipboard.writeText(summary);$('copyStatus').textContent='Ringkasan berhasil disalin. Silakan bagikan kepada PIC.';
  }catch{
    $('consultPreview').focus();$('consultPreview').select();$('copyStatus').textContent='Ringkasan siap. Salin manual dari kolom di atas.';
  }
});
