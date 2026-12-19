import {createManualDocument} from './fileParser';
import {analyzeStudyDocuments} from './turkishAnalyzer';
import type {StudyDeck} from '../types/study';

const SAMPLE_BIOLOGY_NOTES = `Hücre Bölünmesi ve Enerji Metabolizması Ders Notları

Mitokondri: Ökaryot hücrelerde oksijenli solunum yaparak ATP sentezleyen çift zarlı organeldir. Hücrenin enerji santrali olarak adlandırılır ve kendi halkasal DNA'sına sahiptir.

Ribozom: Protein sentezinin gerçekleştiği zarsız organeldir. Hem prokaryot hem de ökaryot hücrelerde ortak olarak bulunur.

Kloroplast: Bitki hücrelerinde ve bazı alglerde fotosentez yaparak ışık enerjisini kimyasal bağ enerjisine dönüştüren çift zarlı organeldir.

Mitoz Bölünme: Vücut hücrelerinde görülen, genetik çeşitlilik sağlamayan ve bir hücreden 2 yeni özdeş hücre oluşturan bölünme şeklidir. Profaz, metafaz, anafaz ve telofaz olmak üzere 4 temel evreden oluşur.

Mayoz Bölünme: Üreme ana hücrelerinde gerçekleşen, kromozom sayısını yarıya indiren ve gamet oluşumunu sağlayan bölünmedir. Krossing over olayı profaz-1 evresinde gerçekleşerek genetik çeşitliliği artırır. Sonuç olarak 4 adet haploit hücre oluşur.

Oksijenli Solunum: Bir glikoz molekülünün oksijen varlığında parçalanması sonucunda yaklaşık 32 ATP üretilen verimli enerji elde etme sürecidir. Glikoliz evresi tüm canlılarda sitoplazmada ortak olarak gerçekleşir.

Enzimler: Kimyasal tepkimelerin aktivasyon enerjisini düşürerek tepkimeyi hızlandıran biyolojik katalizörlerdir. Tepkimeden değişmeden çıkarlar ve sıcaklık değişimlerine karşı oldukça duyarlıdırlar.

Difüzyon: Küçük moleküllerin çok yoğun ortamdan az yoğun ortama doğru enerji harcanmadan kendiliğinden geçişine denir. Hücre zarının canlı olması şart değildir.

Ozmoz: Suyun yarı geçirgen bir zardan az yoğun ortamdan çok yoğun ortama doğru yaptığı özel difüzyon türüdür. Hipertonik ortamda hücre su kaybederek büzülür ve bu olaya plazmoliz denir.`;

const SAMPLE_BIOLOGY_EXAM = `Biyoloji Geçmiş Yıllar Çıkmış Sorular Özeti

1. Aşağıdaki organellerden hangisi çift zarlı olmasına rağmen protein sentezini kendi başına gerçekleştirebilen ve ATP üretiminden sorumlu enerji santralidir?
A) Ribozom
B) Mitokondri
C) Golgi aygıtı
D) Lizozom
Cevap: B

2. Mayoz bölünme sırasında genetik çeşitliliğin sağlanmasına yol açan krossing over olayı hangi evrede gerçekleşir?
A) Profaz-1
B) Metafaz-2
C) Telofaz-1
D) Anafaz-2
Cevap: A

3. Mitoz ve mayoz bölünme arasındaki temel farklar nelerdir? Kromozom sayısı ve oluşan hücre sayısı açısından karşılaştırınız.
4. Enzimler tepkimenin aktivasyon enerjisini nasıl etkiler? Neden sıcaklık artışında enzim yapısı bozulur?
5. Bir glikoz molekülünün oksijenli solunumla yıkılması sonucunda yaklaşık kaç ATP sentezlenir?
6. Ozmoz ile difüzyon arasındaki ortak özellik aşağıdakilerden hangisidir?
7. Bitki hücrelerinde fotosentez yapan çift zarlı organel hangisidir?
8. Aşağıdakilerden hangisi tüm canlılarda sitoplazmada ortak olarak gerçekleşen glikoliz ve ATP üretimi için söylenemez?`;

const SAMPLE_HISTORY_NOTES = `Kurtuluş Savaşı Hazırlık ve Cepheler Özeti

Amasya Genelgesi: 22 Haziran 1919 tarihinde yayımlanan ve Kurtuluş Savaşı'nın gerekçesini, amacını ve yöntemini ilk kez ortaya koyan belgedir. Milletin bağımsızlığını yine milletin azim ve kararının kurtaracağı vurgulanmıştır.

Erzurum Kongresi: 23 Temmuz 1919 tarihinde toplanan, toplanış bakımından bölgesel ancak aldığı kararlar bakımından ulusal olan kongredir. Manda ve himaye ilk kez bu kongrede reddedilmiştir.

Sivas Kongresi: 4 Eylül 1919 tarihinde tüm yurttan delegelerin katılımıyla toplanan ve Anadolu'daki tüm cemiyetlerin tek çatı altında birleştirildiği ulusal kongredir.

Misak-ı Milli: 28 Ocak 1920 tarihinde Son Osmanlı Mebusan Meclisi tarafından kabul edilen ve milli sınırları belirleyen tarihi belgedir.

Türkiye Büyük Millet Meclisi: 23 Nisan 1920 tarihinde Ankara'da açılan, yasama ve yürütme yetkilerini bünyesinde toplayan olağanüstü yetkili meclistir.

Sakarya Meydan Muharebesi: 1921 yılında kazanılan ve Türk ordusunun 1683 yılından beri süren geri çekilişini durduran dönüm noktası niteliğindeki savaştır.

Lozan Barış Antlaşması: 24 Temmuz 1923 tarihinde imzalanarak yeni Türk devletinin bağımsızlığını uluslararası alanda tanıtan temel barış antlaşmasıdır.

Cumhuriyetin İlanı: 29 Ekim 1923 tarihinde gerçekleştirilen ve devlet rejimi tartışmalarına son veren anayasal adımdır.`;

const SAMPLE_HISTORY_EXAM = `İnkılap Tarihi Çıkmış Sorular

1. Manda ve himaye fikri ilk kez aşağıdaki kongrelerden hangisinde reddedilmiştir?
A) Sivas Kongresi
B) Erzurum Kongresi
C) Balıkesir Kongresi
D) Alaşehir Kongresi
Cevap: B

2. Yeni Türk devletinin bağımsızlığını uluslararası alanda tescilleyen antlaşma hangi tarihte imzalanmıştır?
A) 1920
B) 1921
C) 1923
D) 1924
Cevap: C

3. Amasya Genelgesi ile Erzurum Kongresi arasındaki temel fark nedir?
4. Misak-ı Milli kararları hangi meclis tarafından kabul edilmiştir?
5. Sakarya Meydan Muharebesi'nin sonucunda Türk ordusunun stratejik konumu nasıl değişmiştir?`;

export function createSampleDecks(): StudyDeck[] {
  const bioDocs = [
    createManualDocument('Hücre ve Enerji Notları.pdf', SAMPLE_BIOLOGY_NOTES, 'note'),
    createManualDocument('Biyoloji Çıkmış Sorular.docx', SAMPLE_BIOLOGY_EXAM, 'exam'),
  ];
  const bioAnalysis = analyzeStudyDocuments(bioDocs);

  const histDocs = [
    createManualDocument('Kurtuluş Savaşı Özeti.pdf', SAMPLE_HISTORY_NOTES, 'note'),
    createManualDocument('İnkılap Çıkmış Sorular.txt', SAMPLE_HISTORY_EXAM, 'exam'),
  ];
  const histAnalysis = analyzeStudyDocuments(histDocs);

  const now = new Date().toISOString();

  return [
    {
      id: 'sample_bio_deck',
      title: 'Hücre Bölünmesi ve Enerji',
      subject: 'Biyoloji',
      description:
        'Çıkmış sınav kalıplarına göre hazırlanmış örnek ders paketi. Kendi PDF veya Word notlarınızı yükleyerek yenisini oluşturabilirsiniz.',
      createdAt: now,
      updatedAt: now,
      isSample: true,
      documents: bioDocs,
      analysis: bioAnalysis.analysis,
      notes: bioAnalysis.notes,
      questions: bioAnalysis.questions,
      flashcards: bioAnalysis.flashcards,
      missedQuestionIds: [],
      attempts: [],
    },
    {
      id: 'sample_history_deck',
      title: 'Kurtuluş Savaşı ve İlkeler',
      subject: 'Tarih',
      description:
        'Kongreler, tarihler ve çıkmış soru eşleştirmelerini görebileceğiniz örnek tarih seti.',
      createdAt: now,
      updatedAt: new Date(Date.now() - 60000).toISOString(),
      isSample: true,
      documents: histDocs,
      analysis: histAnalysis.analysis,
      notes: histAnalysis.notes,
      questions: histAnalysis.questions,
      flashcards: histAnalysis.flashcards,
      missedQuestionIds: [],
      attempts: [],
    },
  ];
}
