(function(){
  var R=[
    {id:'con',label:'Con dưới 18 tuổi',conds:['Con đẻ, con nuôi hợp pháp hoặc con riêng của vợ/chồng','Không xét thu nhập','Không cần chứng minh khả năng lao động'],docs:'Giấy khai sinh (hoặc quyết định nhận con nuôi); CCCD của con nếu có.'},
    {id:'con18',label:'Con từ 18 tuổi trở lên',conds:['Đang đi học và thu nhập bình quân ≤ 3 triệu đồng/tháng','Hoặc: khuyết tật, mất năng lực hành vi dân sự, không có khả năng lao động (không xét thu nhập)'],docs:'Giấy khai sinh + thẻ sinh viên/xác nhận của trường, hoặc giấy xác nhận khuyết tật.'},
    {id:'vc',label:'Vợ hoặc chồng',conds:['Thu nhập bình quân từ mọi nguồn ≤ 3 triệu đồng/tháng','Nếu trong độ tuổi lao động: suy giảm khả năng lao động từ 81% trở lên','Chưa được người khác đăng ký làm người phụ thuộc trong năm'],docs:'CCCD của vợ/chồng; giấy chứng nhận kết hôn.'},
    {id:'cm',label:'Cha mẹ (cả bên vợ/chồng)',conds:['Thu nhập bình quân từ mọi nguồn ≤ 3 triệu đồng/tháng','Nếu trong độ tuổi lao động: suy giảm khả năng lao động từ 81% trở lên','Chỉ một người con được đăng ký trong năm'],docs:'CCCD của cha/mẹ; giấy khai sinh của bạn hoặc giấy tờ chứng minh quan hệ.'},
    {id:'khac',label:'Anh chị em, ông bà, cháu…',conds:['Không nơi nương tựa, sống cùng bạn','Bạn có nghĩa vụ nuôi dưỡng theo Luật Hôn nhân và gia đình','Thu nhập ≤ 3 triệu đồng/tháng; trong tuổi lao động thì suy giảm từ 81%'],docs:'CCCD; bảng kê 07/XN-NPT-TNCN; giấy tờ chứng minh quan hệ.'}
  ];
  var ON='width: 100%; min-height: 52px; padding: 14px 18px; border-radius: 10px; text-align: left; font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; border: 2px solid #1D4ED8; background: #EFF6FF; color: #1E3A8A';
  var OFF='width: 100%; min-height: 52px; padding: 14px 18px; border-radius: 10px; text-align: left; font: inherit; font-size: 16px; font-weight: 500; cursor: pointer; border: 1px solid #CBD5E1; background: #FFFFFF; color: #14213D';
  var CHECK='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex: none; margin-top: 1px"><path d="M20 6 9 17l-5-5"></path></svg>';
  var cur='con', list=document.getElementById('rel-list');
  function render(){
    var sel=R.filter(function(r){return r.id===cur;})[0];
    list.innerHTML='';
    R.forEach(function(r){var b=document.createElement('button');b.type='button';b.textContent=r.label;b.setAttribute('style',r.id===cur?ON:OFF);b.setAttribute('aria-pressed',r.id===cur);b.onclick=function(){cur=r.id;render();};list.appendChild(b);});
    document.getElementById('rel-label').textContent=sel.label;
    var c=document.getElementById('rel-conds');c.innerHTML='';
    sel.conds.forEach(function(t){var d=document.createElement('div');d.setAttribute('style','display: flex; gap: 12px; align-items: flex-start; font-size: 16px; line-height: 1.55');d.innerHTML=CHECK;var s=document.createElement('span');s.textContent=t;d.appendChild(s);c.appendChild(d);});
    document.getElementById('rel-docs').textContent=sel.docs;
  }
  if(list) render();
})();
