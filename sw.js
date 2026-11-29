/* العارض الآمن - خدمة بسيطة عشان الموقع يتسطّب على الموبايل ويظهر في قايمة «مشاركة».
   ما بتحفظش أي حاجة: كل الطلبات بتروح للنت عادي، فأي تحديث بيوصل على طول. */
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function(){ /* بنسيب المتصفح يجيب كل حاجة من النت */ });
