# Fizik Laboratuvarı öğrenci tasarım ekibi

Bu tasarım çalışmasında iki yapay zekâ ajanı farklı sınıf düzeylerinin ihtiyaçlarını temsil etti. Ürün tasarımcısı ve uygulama sorumlusu da yapay zekâ rolleriydi. Aşağıdaki öğrenci soruları tasarım varsayımlarıdır. Henüz öğrencilerle görüşme veya kullanılabilirlik testi yapılmadı.

| Ekipteki rol | Tasarım kararı verirken sorduğu soru | Uygulamadaki karşılığı |
| --- | --- | --- |
| 9–10. sınıf öğrenci temsilcisi | Telefonda ilk deneyimi bulup hangi ayarı değiştireceğimi anlayabilir miyim? | Sınıf seçimi, kısa soru, ilk ölçüm yönergesi ve iki çalışma biçimi |
| 11–12. sınıf öğrenci temsilcisi | Konuyu kendi kelimelerimle bulabilir, iki durumu karşılaştırabilir ve yanılgımı açıklayabilir miyim? | Konuşma dilinde arama, tahminin gerekçesi ve başlangıç değerleri ayarlanmış deney |
| Ürün tasarımcısı | Çizim ile soru aynı fiziksel durumu anlatıyor mu? Yanıtı erken veriyor muyuz? | Sınıfa özel çizimler, tahminden sonra sonuç, doğru ve yanlış seçenekler için ayrı işaretler |
| Uygulama ve erişilebilirlik sorumlusu | Telefon, klavye ve açık ya da koyu temada aynı işlemi tamamlayabilir miyim? | Açılır menü, katlanır filtreler, klavye ile arama ve ölçüm defterinden çıkınca odağın geri gelmesi |

Tasarımcı görsel hiyerarşi, tipografi ve yerleşim için `frontend-design` ve `frontend-design-direction` becerilerini kullandı. Uygulama kontrollerinde `accessibility` ve `browser-qa` becerilerinden yararlanıldı.

## Öğrencilerle denenebilecek dört görev

Öğrenciye yalnızca görev cümlesini verin. İlk dokunduğu öğeyi, takıldığı adımı ve sonucu kendi sözleriyle açıklayıp açıklayamadığını gözlemleyin.

| Sınıf | Görev | Gözlenecek davranış |
| --- | --- | --- |
| 9 | Bir tahta bloğun daha yoğun bir sıvıda ne kadar batacağını tahmin et ve dene. | Bloğun özkütlesini sabit tutarak sıvıyı değiştirebiliyor mu? |
| 10 | Direnç aynıyken gerilimi iki katına çıkar. İki akım değerini karşılaştır. | 6 V ve 12 V için 1,5 A ve 3 A ölçümlerini kendi başına okuyabiliyor mu? |
| 11 | “Eğik atış” deneyini bul. Aynı süratle 30° ve 60° açıyla atılan topları karşılaştır. | Menzil ile maksimum yüksekliği birbirinden ayırabiliyor mu? |
| 12 | Kırmızı ışık altındaki sodyumdan elektron koparmak için önce ışık şiddetini, sonra dalga boyunu değiştir. | Şiddet ve foton enerjisi arasındaki farkı ölçümle açıklayabiliyor mu? |

## Tasarımı güncellerken

[Sorular ve deney ayarları](../src/core/student_questions.js), [fizik çizimleri](../src/core/student_diagrams.js) ve [giriş ekranı stilleri](../css/student-home.css) birlikte kontrol edilir. Yeni bir soru eklendiğinde çizimdeki sayıları deneyin başlangıç değerleriyle karşılaştırın. Sonuç metnini çizim olmadan da anlaşılacak şekilde yazın.

Yerel sunucu çalışırken `node tests/verify_student_home.mjs` komutu sınıf seçimini, kart sorularını, aramayı, mobil menüyü ve dört deneyin açılış ayarlarını sınar. Varsayılan adres `http://127.0.0.1:8080/` olup `SIM_TEST_URL` ile değiştirilebilir.
