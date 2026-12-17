import type { SupportedLocale } from '@/store/locale'
interface SupportCopy {
  title: string
  heading: string
  search: string
  topics: string
  results: string
  faq: string
  guide: string
  empty: string
  more: string
  contact: string
  questions: [string, string][]
}
export const supportHome: Record<SupportedLocale, SupportCopy> = {
  en: {
    title: 'Help Center',
    heading: 'How can we help?',
    search: 'Search installation, activation, sync…',
    topics: 'Help topics',
    results: 'Search results',
    faq: 'Frequently asked questions',
    guide: 'View guide',
    empty: 'No matches. Try another keyword or contact support.',
    more: 'Still need help?',
    contact: 'Contact support',
    questions: [
      [
        'How do I install a Garmin watch face?',
        'Choose a face on Wristo and open it in Connect IQ. Select your watch, tap Install, then sync with Garmin Connect.',
      ],
      [
        'Where do I enter my activation code?',
        'Open wristo.io/code and enter your purchase email and the six-digit code on your watch. Then sync with Garmin Connect.',
      ],
      [
        'Why do I see an activation prompt after paying?',
        'Check that you’re using the email from your purchase. Enter the current code on your watch to restore access, then sync again.',
      ],
      [
        'How do I change colors and data fields?',
        'Open the installed watch face in Connect IQ, select Settings, choose your colors and data fields, then save and sync.',
      ],
      [
        'Why isn’t the weather updating?',
        'Check Bluetooth and your internet connection. Allow Garmin Connect to use location and run in the background, then sync manually.',
      ],
    ],
  },
  zh: {
    title: '支持中心',
    heading: '有什么可以帮你？',
    search: '搜索安装、激活、同步等问题',
    topics: '帮助分类',
    results: '搜索结果',
    faq: '常见问题',
    guide: '查看指南',
    empty: '没有找到相关内容，请换个关键词或联系支持团队。',
    more: '还需要帮助？',
    contact: '联系支持团队',
    questions: [
      [
        '如何将表盘安装到 Garmin 手表？',
        '在 Wristo 选择表盘，跳转到 Connect IQ 商店，选择手表并安装。打开 Garmin Connect 同步后，在手表上切换表盘。',
      ],
      [
        '在哪里输入手表上的激活码？',
        '打开激活页面，输入购买邮箱和手表显示的 6 位激活码，完成后同步 Garmin Connect。',
      ],
      [
        '已经购买，为什么手表仍提示激活？',
        '请先确认登录邮箱与购买时一致，再用手表当前显示的激活码恢复授权并同步。',
      ],
      [
        '如何更改表盘颜色和数据字段？',
        '在 Connect IQ 中打开已安装的表盘，进入设置，调整可用的颜色和数据字段，保存并同步。',
      ],
      [
        '天气数据没有更新，怎么办？',
        '检查手机蓝牙和网络连接，确认 Garmin Connect 可以在后台运行并使用定位，再手动同步。',
      ],
    ],
  },
  de: {
    title: 'Hilfe',
    heading: 'Wie können wir helfen?',
    search: 'Installation, Aktivierung, Sync…',
    topics: 'Hilfethemen',
    results: 'Suchergebnisse',
    faq: 'Häufige Fragen',
    guide: 'Anleitung lesen',
    empty: 'Keine Treffer. Versuche einen anderen Suchbegriff.',
    more: 'Noch Fragen?',
    contact: 'Support kontaktieren',
    questions: [
      [
        'Wie installiere ich ein Zifferblatt?',
        'Öffne das Zifferblatt über Wristo in Connect IQ. Wähle deine Uhr, tippe auf Installieren und synchronisiere mit Garmin Connect.',
      ],
      [
        'Wo gebe ich den Aktivierungscode ein?',
        'Gib auf wristo.io/code die beim Kauf verwendete E-Mail-Adresse und den sechsstelligen Code deiner Uhr ein. Synchronisiere anschließend die Uhr.',
      ],
      [
        'Warum muss ich nach dem Kauf erneut aktivieren?',
        'Prüfe die E-Mail-Adresse deines Kaufs. Verwende den aktuellen Code deiner Uhr und synchronisiere erneut.',
      ],
      [
        'Wie ändere ich Farben und Datenfelder?',
        'Öffne die Einstellungen des Zifferblatts in Connect IQ. Speichere die Änderungen und synchronisiere die Uhr.',
      ],
      [
        'Warum aktualisiert sich das Wetter nicht?',
        'Prüfe Bluetooth und Internet. Erlaube Garmin Connect den Standortzugriff und die Hintergrundaktivität. Synchronisiere dann manuell.',
      ],
    ],
  },
  es: {
    title: 'Centro de ayuda',
    heading: '¿Cómo podemos ayudarte?',
    search: 'Instalación, activación, sincronización…',
    topics: 'Temas de ayuda',
    results: 'Resultados de búsqueda',
    faq: 'Preguntas frecuentes',
    guide: 'Ver guía',
    empty: 'Sin resultados. Prueba con otra palabra.',
    more: '¿Necesitas más ayuda?',
    contact: 'Contactar con soporte',
    questions: [
      [
        '¿Cómo instalo una esfera?',
        'Abre la esfera de Wristo en Connect IQ, selecciona tu reloj, pulsa Instalar y sincroniza con Garmin Connect.',
      ],
      [
        '¿Dónde introduzco el código de activación?',
        'En wristo.io/code, introduce el correo de compra y el código de seis dígitos del reloj. Después, sincroniza.',
      ],
      [
        '¿Por qué se pide la activación si ya he pagado?',
        'Comprueba el correo de compra, usa el código actual del reloj para recuperar el acceso y vuelve a sincronizar.',
      ],
      [
        '¿Cómo cambio los colores y los campos de datos?',
        'Abre los ajustes de la esfera en Connect IQ, guarda los cambios y sincroniza el reloj.',
      ],
      [
        '¿Por qué no se actualiza el tiempo?',
        'Comprueba el Bluetooth e Internet. Permite que Garmin Connect use la ubicación y funcione en segundo plano. Sincroniza manualmente.',
      ],
    ],
  },
  fr: {
    title: 'Centre d’aide',
    heading: 'Comment vous aider ?',
    search: 'Installation, activation, synchronisation…',
    topics: 'Rubriques d’aide',
    results: 'Résultats de recherche',
    faq: 'Questions fréquentes',
    guide: 'Voir le guide',
    empty: 'Aucun résultat. Essayez un autre mot-clé.',
    more: 'Encore besoin d’aide ?',
    contact: 'Contacter l’assistance',
    questions: [
      [
        'Comment installer un cadran ?',
        'Depuis Wristo, ouvrez le cadran dans Connect IQ. Choisissez votre montre, appuyez sur Installer et synchronisez avec Garmin Connect.',
      ],
      [
        'Où saisir mon code d’activation ?',
        'Sur wristo.io/code, saisissez l’adresse e-mail utilisée pour l’achat et le code à six chiffres de la montre. Lancez la synchronisation.',
      ],
      [
        'Pourquoi faut-il activer le cadran après l’achat ?',
        'Vérifiez l’adresse e-mail de l’achat. Utilisez le code actuel de la montre pour rétablir l’accès, puis synchronisez à nouveau.',
      ],
      [
        'Comment modifier les couleurs et les champs de données ?',
        'Ouvrez les réglages du cadran dans Connect IQ, enregistrez vos modifications et synchronisez la montre.',
      ],
      [
        'Pourquoi la météo ne se met-elle pas à jour ?',
        'Vérifiez le Bluetooth et Internet. Autorisez Garmin Connect à utiliser la localisation et à fonctionner en arrière-plan, puis synchronisez manuellement.',
      ],
    ],
  },
  it: {
    title: 'Centro assistenza',
    heading: 'Come possiamo aiutarti?',
    search: 'Installazione, attivazione, sincronizzazione…',
    topics: 'Argomenti',
    results: 'Risultati di ricerca',
    faq: 'Domande frequenti',
    guide: 'Leggi la guida',
    empty: 'Nessun risultato. Prova un’altra parola.',
    more: 'Ti serve ancora aiuto?',
    contact: 'Contatta l’assistenza',
    questions: [
      [
        'Come installo un quadrante?',
        'Da Wristo, apri il quadrante in Connect IQ. Scegli l’orologio, tocca Installa e sincronizza con Garmin Connect.',
      ],
      [
        'Dove inserisco il codice di attivazione?',
        'Su wristo.io/code inserisci l’email usata per l’acquisto e il codice a sei cifre dell’orologio. Poi sincronizza.',
      ],
      [
        'Perché mi viene chiesto di attivare il quadrante dopo il pagamento?',
        'Verifica l’email di acquisto, usa il codice attuale dell’orologio per ripristinare l’accesso e sincronizza di nuovo.',
      ],
      [
        'Come cambio colori e campi dati?',
        'Apri le impostazioni del quadrante in Connect IQ, salva le modifiche e sincronizza.',
      ],
      [
        'Perché il meteo non si aggiorna?',
        'Controlla Bluetooth e Internet. Consenti a Garmin Connect di usare la posizione e funzionare in background, poi sincronizza manualmente.',
      ],
    ],
  },
  'pt-br': {
    title: 'Central de ajuda',
    heading: 'Como podemos ajudar?',
    search: 'Instalação, ativação, sincronização…',
    topics: 'Tópicos de ajuda',
    results: 'Resultados da busca',
    faq: 'Perguntas frequentes',
    guide: 'Ver guia',
    empty: 'Nenhum resultado. Tente outro termo.',
    more: 'Ainda precisa de ajuda?',
    contact: 'Falar com o suporte',
    questions: [
      [
        'Como instalo um mostrador?',
        'Abra o mostrador da Wristo no Connect IQ, escolha o relógio, toque em Instalar e sincronize com o Garmin Connect.',
      ],
      [
        'Onde insiro o código de ativação?',
        'Em wristo.io/code, informe o e-mail da compra e o código de seis dígitos do relógio. Depois, sincronize.',
      ],
      [
        'Por que a ativação é solicitada mesmo após o pagamento?',
        'Confira o e-mail da compra, use o código atual do relógio para recuperar o acesso e sincronize novamente.',
      ],
      [
        'Como altero as cores e os campos de dados?',
        'Abra as configurações do mostrador no Connect IQ, salve as alterações e sincronize.',
      ],
      [
        'Por que a previsão do tempo não é atualizada?',
        'Confira o Bluetooth e a internet. Permita que o Garmin Connect acesse a localização e funcione em segundo plano. Sincronize manualmente.',
      ],
    ],
  },
  nl: {
    title: 'Helpcentrum',
    heading: 'Hoe kunnen we helpen?',
    search: 'Installatie, activering, synchronisatie…',
    topics: 'Onderwerpen',
    results: 'Zoekresultaten',
    faq: 'Veelgestelde vragen',
    guide: 'Bekijk de uitleg',
    empty: 'Geen resultaten. Probeer een andere zoekterm.',
    more: 'Meer hulp nodig?',
    contact: 'Neem contact op',
    questions: [
      [
        'Hoe installeer ik een wijzerplaat?',
        'Open de wijzerplaat van Wristo in Connect IQ, kies je horloge, tik op Installeren en synchroniseer met Garmin Connect.',
      ],
      [
        'Waar voer ik mijn activeringscode in?',
        'Vul op wristo.io/code het e-mailadres van je aankoop en de zescijferige code van je horloge in. Synchroniseer daarna.',
      ],
      [
        'Waarom moet ik na betaling opnieuw activeren?',
        'Controleer het e-mailadres van je aankoop. Herstel de toegang met de huidige code van je horloge en synchroniseer opnieuw.',
      ],
      [
        'Hoe wijzig ik kleuren en gegevensvelden?',
        'Open de instellingen van de wijzerplaat in Connect IQ, sla je wijzigingen op en synchroniseer.',
      ],
      [
        'Waarom wordt het weer niet bijgewerkt?',
        'Controleer Bluetooth en internet. Geef Garmin Connect toegang tot je locatie en laat de app op de achtergrond werken. Synchroniseer handmatig.',
      ],
    ],
  },
  pl: {
    title: 'Centrum pomocy',
    heading: 'Jak możemy pomóc?',
    search: 'Instalacja, aktywacja, synchronizacja…',
    topics: 'Tematy pomocy',
    results: 'Wyniki wyszukiwania',
    faq: 'Najczęstsze pytania',
    guide: 'Zobacz poradnik',
    empty: 'Brak wyników. Spróbuj innego hasła.',
    more: 'Potrzebujesz pomocy?',
    contact: 'Skontaktuj się z nami',
    questions: [
      [
        'Jak zainstalować tarczę?',
        'Otwórz tarczę z Wristo w Connect IQ, wybierz zegarek, dotknij opcji Zainstaluj i zsynchronizuj z Garmin Connect.',
      ],
      [
        'Gdzie wpisać kod aktywacyjny?',
        'Na wristo.io/code wpisz adres e-mail podany przy zakupie i sześciocyfrowy kod z zegarka. Następnie zsynchronizuj zegarek.',
      ],
      [
        'Dlaczego po zakupie nadal widzę prośbę o aktywację?',
        'Sprawdź adres e-mail użyty przy zakupie. Przywróć dostęp za pomocą aktualnego kodu z zegarka i ponownie zsynchronizuj zegarek.',
      ],
      [
        'Jak zmienić kolory i pola danych?',
        'Otwórz ustawienia tarczy w Connect IQ, zapisz zmiany i zsynchronizuj zegarek.',
      ],
      [
        'Dlaczego pogoda się nie aktualizuje?',
        'Sprawdź Bluetooth i internet. Zezwól Garmin Connect na dostęp do lokalizacji i pracę w tle. Uruchom ręczną synchronizację.',
      ],
    ],
  },
  sv: {
    title: 'Hjälpcenter',
    heading: 'Hur kan vi hjälpa dig?',
    search: 'Installation, aktivering, synkning…',
    topics: 'Hjälpämnen',
    results: 'Sökresultat',
    faq: 'Vanliga frågor',
    guide: 'Visa guide',
    empty: 'Inga träffar. Prova ett annat sökord.',
    more: 'Behöver du mer hjälp?',
    contact: 'Kontakta supporten',
    questions: [
      [
        'Hur installerar jag en urtavla?',
        'Öppna urtavlan från Wristo i Connect IQ, välj din klocka, tryck på Installera och synkronisera med Garmin Connect.',
      ],
      [
        'Var anger jag aktiveringskoden?',
        'Ange e-postadressen från köpet och klockans sexsiffriga kod på wristo.io/code. Synkronisera sedan.',
      ],
      [
        'Varför krävs aktivering efter betalning?',
        'Kontrollera e-postadressen från köpet. Återställ åtkomsten med klockans aktuella kod och synkronisera igen.',
      ],
      [
        'Hur ändrar jag färger och datafält?',
        'Öppna urtavlans inställningar i Connect IQ, spara ändringarna och synkronisera.',
      ],
      [
        'Varför uppdateras inte vädret?',
        'Kontrollera Bluetooth och internet. Låt Garmin Connect använda din plats och köras i bakgrunden. Synkronisera manuellt.',
      ],
    ],
  },
  da: {
    title: 'Hjælpecenter',
    heading: 'Hvordan kan vi hjælpe?',
    search: 'Installation, aktivering, synkronisering…',
    topics: 'Hjælpeemner',
    results: 'Søgeresultater',
    faq: 'Ofte stillede spørgsmål',
    guide: 'Se vejledning',
    empty: 'Ingen resultater. Prøv et andet søgeord.',
    more: 'Brug for mere hjælp?',
    contact: 'Kontakt support',
    questions: [
      [
        'Hvordan installerer jeg en urskive?',
        'Åbn urskiven fra Wristo i Connect IQ, vælg dit ur, tryk på Installer, og synkroniser med Garmin Connect.',
      ],
      [
        'Hvor indtaster jeg aktiveringskoden?',
        'Indtast den e-mailadresse, du brugte ved købet, og den sekscifrede kode fra uret på wristo.io/code. Synkroniser derefter.',
      ],
      [
        'Hvorfor skal jeg aktivere igen efter betaling?',
        'Tjek e-mailadressen fra købet. Gendan adgangen med den aktuelle kode fra uret, og synkroniser igen.',
      ],
      [
        'Hvordan ændrer jeg farver og datafelter?',
        'Åbn urskivens indstillinger i Connect IQ, gem ændringerne, og synkroniser.',
      ],
      [
        'Hvorfor opdateres vejret ikke?',
        'Tjek Bluetooth og internet. Giv Garmin Connect adgang til din placering og tilladelse til at køre i baggrunden. Synkroniser manuelt.',
      ],
    ],
  },
  cs: {
    title: 'Centrum nápovědy',
    heading: 'Jak vám můžeme pomoci?',
    search: 'Instalace, aktivace, synchronizace…',
    topics: 'Témata nápovědy',
    results: 'Výsledky hledání',
    faq: 'Časté dotazy',
    guide: 'Zobrazit návod',
    empty: 'Žádné výsledky. Zkuste jiný výraz.',
    more: 'Potřebujete další pomoc?',
    contact: 'Kontaktovat podporu',
    questions: [
      [
        'Jak nainstaluji ciferník?',
        'Otevřete ciferník z Wristo v Connect IQ, vyberte hodinky, klepněte na Instalovat a synchronizujte s Garmin Connect.',
      ],
      [
        'Kam zadám aktivační kód?',
        'Na wristo.io/code zadejte e-mail použitý při nákupu a šestimístný kód z hodinek. Poté hodinky synchronizujte.',
      ],
      [
        'Proč se po zaplacení znovu zobrazuje výzva k aktivaci?',
        'Zkontrolujte e-mail použitý při nákupu. Obnovte přístup pomocí aktuálního kódu z hodinek a opakujte synchronizaci.',
      ],
      [
        'Jak změním barvy a datová pole?',
        'Otevřete nastavení ciferníku v Connect IQ, uložte změny a synchronizujte hodinky.',
      ],
      [
        'Proč se počasí neaktualizuje?',
        'Zkontrolujte Bluetooth a internet. Povolte aplikaci Garmin Connect přístup k poloze a běh na pozadí. Spusťte ruční synchronizaci.',
      ],
    ],
  },
  ja: {
    title: 'ヘルプセンター',
    heading: '何かお困りですか？',
    search: 'インストール、認証、同期などを検索',
    topics: 'トピック',
    results: '検索結果',
    faq: 'よくある質問',
    guide: 'ガイドを見る',
    empty: '該当する項目がありません。別のキーワードをお試しください。',
    more: '解決しませんか？',
    contact: 'サポートに問い合わせる',
    questions: [
      [
        'ウォッチフェイスをインストールするには？',
        'Wristo で選んだウォッチフェイスを Connect IQ で開き、時計を選択してインストールします。その後、Garmin Connect で同期してください。',
      ],
      [
        '認証コードはどこに入力しますか？',
        'wristo.io/code に購入時のメールアドレスと時計に表示された6桁のコードを入力し、同期してください。',
      ],
      [
        '購入後も認証を求められるのはなぜですか？',
        '購入時のメールアドレスを確認し、時計に現在表示されているコードで利用権を復元してから再度同期してください。',
      ],
      [
        '色やデータ項目を変更するには？',
        'Connect IQ でウォッチフェイスの設定を開き、変更を保存して同期してください。',
      ],
      [
        '天気が更新されないときは？',
        'Bluetooth とインターネット接続を確認し、Garmin Connect に位置情報の利用とバックグラウンド動作を許可してから手動で同期してください。',
      ],
    ],
  },
  ko: {
    title: '고객 지원',
    heading: '무엇을 도와드릴까요?',
    search: '설치, 활성화, 동기화 검색',
    topics: '도움말 주제',
    results: '검색 결과',
    faq: '자주 묻는 질문',
    guide: '가이드 보기',
    empty: '검색 결과가 없습니다. 다른 검색어를 입력해 주세요.',
    more: '도움이 더 필요하신가요?',
    contact: '고객 지원 문의',
    questions: [
      [
        '시계 화면은 어떻게 설치하나요?',
        'Wristo에서 선택한 시계 화면을 Connect IQ에서 열고 시계를 선택하세요. 설치를 누른 후 Garmin Connect와 동기화하세요.',
      ],
      [
        '활성화 코드는 어디에 입력하나요?',
        'wristo.io/code에서 구매 시 사용한 이메일 주소와 시계에 표시된 6자리 코드를 입력한 뒤 동기화하세요.',
      ],
      [
        '구매 후에도 활성화 요청이 표시되는 이유는 무엇인가요?',
        '구매 시 사용한 이메일 주소를 확인하세요. 시계에 현재 표시된 코드로 이용 권한을 복원한 뒤 다시 동기화하세요.',
      ],
      [
        '색상과 데이터 필드는 어떻게 변경하나요?',
        'Connect IQ에서 시계 화면 설정을 열고 변경 사항을 저장한 뒤 동기화하세요.',
      ],
      [
        '날씨가 업데이트되지 않으면 어떻게 하나요?',
        '블루투스와 인터넷 연결을 확인하세요. Garmin Connect에 위치 접근과 백그라운드 실행을 허용한 뒤 수동으로 동기화하세요.',
      ],
    ],
  },
}
