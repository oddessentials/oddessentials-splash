var poster = document.querySelector(".video a img");
function checkPoster() {
  if (poster.naturalWidth > 120) return;
  if (poster.src.indexOf("maxresdefault") > -1) poster.src = poster.src.replace("maxresdefault", "hqdefault");
  else poster.style.visibility = "hidden";
}
poster.addEventListener("load", checkPoster);
if (poster.complete) checkPoster();
document.querySelector(".video a").addEventListener("click", function (e) {
  e.preventDefault();
  var f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + this.dataset.yt + "?autoplay=1&rel=0";
  f.title = "Video";
  f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  this.replaceWith(f);
});
