(function(){
var D=window.PROJETS||[],B=window.PROJ_BASE,lb=document.getElementById('lb');if(!lb)return;
var im=lb.querySelector('img'),cap=lb.querySelector('figcaption'),p=null,i=0,retour=null;
function show(){var n=p.images[i];im.src=B+n+'.webp';im.alt=p.titre;cap.textContent=p.titre+(p.lieu?' · '+p.lieu:'')+' · '+p.nature+' ('+(i+1)+'/'+p.images.length+')';}
function open(id){p=D.filter(function(x){return x.id===id})[0];if(!p)return;i=0;retour=document.activeElement;lb.hidden=false;lb.querySelector('.lb-x').focus();document.body.style.overflow='hidden';show();}
function close(){lb.hidden=true;document.body.style.overflow='';if(location.hash)history.replaceState(null,'',location.pathname);if(retour)retour.focus();}
function go(d){i=(i+d+p.images.length)%p.images.length;show();}
document.getElementById('grille').addEventListener('click',function(e){var a=e.target.closest('.proj');if(a){e.preventDefault();open(a.dataset.id);}});
lb.querySelector('.lb-x').onclick=close;lb.querySelector('.lb-p').onclick=function(){go(-1)};lb.querySelector('.lb-n').onclick=function(){go(1)};
lb.addEventListener('click',function(e){if(e.target===lb)close();});
document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')close();if(e.key==='Tab'){var b=[].slice.call(lb.querySelectorAll('button')),k=b.indexOf(document.activeElement);e.preventDefault();b[(k+(e.shiftKey?-1:1)+b.length)%b.length].focus();}if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1);});
var t0;lb.addEventListener('touchstart',function(e){t0=e.touches[0].clientX},{passive:true});lb.addEventListener('touchend',function(e){var d=e.changedTouches[0].clientX-t0;if(Math.abs(d)>50)go(d>0?-1:1)});
document.getElementById('filtres').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
 [].forEach.call(this.children,function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});
 [].forEach.call(document.querySelectorAll('.proj'),function(a){a.hidden=!(b.dataset.f==='*'||a.dataset.cat===b.dataset.f)});});
if(location.hash.indexOf('#p-')===0)open(location.hash.slice(3));
})();
