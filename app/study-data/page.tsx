
"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useAppLanguage } from "@/app/component/AppLanguage";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
} from "firebase/firestore";

type StudyRecord = {
  id: string;
  date: string;
  time?: string;
  startedAt?: number;
  deckName: string;
  answered: number;
  correct: number;
  incorrect: number;
  duration: number;
};

type AppLanguage = "ja" | "de" | "en" | "zh-CN" | "zh-TW" | "es" | "ko" | "fr" | "it" | "pt" | "id" | "ig" | "sv" | "nb" | "da" | "fi" | "nl" | "pl" | "cs" | "ro" | "hu" | "hr" | "sr" | "bg" | "sk" | "lt" | "lv" | "et" | "is" | "ca" | "el" | "tr" | "ru" | "uk" | "ar" | "hi" | "bn" | "ur" | "fa" | "he" | "th" | "vi" | "ms" | "fil" | "yo" | "ha" | "sw";

const translations: Record<AppLanguage, Record<string, string>> = {
  ja: {
    eyebrow: "YOUR PROGRESS",
    title: "学習記録",
    subtitle: "積み重ねた学習を、振り返る。",
    loading: "学習記録を読み込み中...",
    loadError: "学習記録を読み込めませんでした。",
    overview: "OVERVIEW",
    total: "累計",
    sessions: "セッション",
    answered: "回答数",
    questions: "問",
    correct: "正解",
    incorrect: "不正解",
    accuracy: "正答率",
    studyTime: "学習時間",
    history: "HISTORY",
    historyTitle: "学習履歴",
    records: "件",
    emptyTitle: "ここから始めよう。",
    emptyDescription: "まだ学習記録がありません。\n単語を学習すると、ここに記録されます。",
    noDeckName: "デッキ名なし",
    delete: "削除",
    deleteConfirm: "この学習記録を削除しますか？",
    deleteError: "学習記録の削除に失敗しました。",
    minutes: "分",
    seconds: "秒",
    time: "時間",
    calendar: "CALENDAR",
    calendarTitle: "学習カレンダー",
    prevMonth: "前の月",
    nextMonth: "次の月",
    today: "今月",
    studiedDays: "日 学習",
    clearFilter: "すべて表示",
  },

  de: {
    eyebrow: "YOUR PROGRESS",
    title: "Lernverlauf",
    subtitle: "Blicke auf deine bisherigen Lernfortschritte zurück.",
    loading: "Lernaufzeichnungen werden geladen...",
    loadError: "Die Lernaufzeichnungen konnten nicht geladen werden.",
    overview: "OVERVIEW",
    total: "Gesamt",
    sessions: "Sitzungen",
    answered: "Beantwortet",
    questions: " Fragen",
    correct: "Richtig",
    incorrect: "Falsch",
    accuracy: "Trefferquote",
    studyTime: "Lernzeit",
    history: "HISTORY",
    historyTitle: "Lernhistorie",
    records: "Einträge",
    emptyTitle: "Hier beginnt deine Lernreise.",
    emptyDescription: "Noch keine Lernaufzeichnungen vorhanden.\nSobald du mit dem Lernen beginnst, erscheinen deine Einträge hier.",
    noDeckName: "Unbenanntes Deck",
    delete: "Löschen",
    deleteConfirm: "Möchtest du diesen Lerneintrag wirklich löschen?",
    deleteError: "Der Lerneintrag konnte nicht gelöscht werden.",
    minutes: "Min.",
    seconds: "Sek.",
    time: "Zeit",
    calendar: "CALENDAR",
    calendarTitle: "Lernkalender",
    prevMonth: "Voriger Monat",
    nextMonth: "Nächster Monat",
    today: "Dieser Monat",
    studiedDays: "Lerntage",
    clearFilter: "Alle anzeigen",
  },

  en: {
    eyebrow: "YOUR PROGRESS",
    title: "Study Records",
    subtitle: "Look back on everything you've learned.",
    loading: "Loading study records...",
    loadError: "Failed to load study records.",
    overview: "OVERVIEW",
    total: "Total",
    sessions: "sessions",
    answered: "Answered",
    questions: " questions",
    correct: "Correct",
    incorrect: "Incorrect",
    accuracy: "Accuracy",
    studyTime: "Study Time",
    history: "HISTORY",
    historyTitle: "Study History",
    records: "records",
    emptyTitle: "Your journey starts here.",
    emptyDescription: "No study records yet.\nYour records will appear here once you start studying.",
    noDeckName: "Untitled Deck",
    delete: "Delete",
    deleteConfirm: "Are you sure you want to delete this study record?",
    deleteError: "Failed to delete the study record.",
    minutes: "min",
    seconds: "sec",
    time: "Time",
    calendar: "CALENDAR",
    calendarTitle: "Study Calendar",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    today: "This month",
    studiedDays: "study days",
    clearFilter: "Show all",
  },

  "zh-CN": {
    eyebrow: "YOUR PROGRESS",
    title: "学习记录",
    subtitle: "回顾每一次积累的学习成果。",
    loading: "正在加载学习记录...",
    loadError: "无法加载学习记录。",
    overview: "OVERVIEW",
    total: "累计",
    sessions: "次学习",
    answered: "答题数",
    questions: "题",
    correct: "正确",
    incorrect: "错误",
    accuracy: "正确率",
    studyTime: "学习时间",
    history: "HISTORY",
    historyTitle: "学习历史",
    records: "条记录",
    emptyTitle: "从这里开始吧。",
    emptyDescription: "目前还没有学习记录。\n开始学习单词后，记录就会显示在这里。",
    noDeckName: "未命名牌组",
    delete: "删除",
    deleteConfirm: "确定要删除这条学习记录吗？",
    deleteError: "删除学习记录失败。",
    minutes: "分钟",
    seconds: "秒",
    time: "用时",
    calendar: "CALENDAR",
    calendarTitle: "学习日历",
    prevMonth: "上个月",
    nextMonth: "下个月",
    today: "本月",
    studiedDays: "天学习",
    clearFilter: "显示全部",
  },

  "zh-TW": {
    eyebrow: "YOUR PROGRESS",
    title: "學習紀錄",
    subtitle: "回顧每一次累積的學習成果。",
    loading: "正在載入學習紀錄...",
    loadError: "無法載入學習紀錄。",
    overview: "OVERVIEW",
    total: "累計",
    sessions: "次學習",
    answered: "作答數",
    questions: "題",
    correct: "答對",
    incorrect: "答錯",
    accuracy: "答對率",
    studyTime: "學習時間",
    history: "HISTORY",
    historyTitle: "學習歷史",
    records: "筆紀錄",
    emptyTitle: "從這裡開始吧。",
    emptyDescription: "目前還沒有學習紀錄。\n開始學習單字後，紀錄就會顯示在這裡。",
    noDeckName: "未命名牌組",
    delete: "刪除",
    deleteConfirm: "確定要刪除這筆學習紀錄嗎？",
    deleteError: "刪除學習紀錄失敗。",
    minutes: "分鐘",
    seconds: "秒",
    time: "用時",
    calendar: "CALENDAR",
    calendarTitle: "學習日曆",
    prevMonth: "上個月",
    nextMonth: "下個月",
    today: "本月",
    studiedDays: "天學習",
    clearFilter: "顯示全部",
  },

  es: {
    eyebrow: "YOUR PROGRESS",
    title: "Registro de estudio",
    subtitle: "Repasa todo lo que has aprendido.",
    loading: "Cargando registros de estudio...",
    loadError: "No se pudieron cargar los registros de estudio.",
    overview: "OVERVIEW",
    total: "Total",
    sessions: "sesiones",
    answered: "Respondidas",
    questions: " preguntas",
    correct: "Correctas",
    incorrect: "Incorrectas",
    accuracy: "Porcentaje de aciertos",
    studyTime: "Tiempo de estudio",
    history: "HISTORY",
    historyTitle: "Historial de estudio",
    records: "registros",
    emptyTitle: "Tu camino comienza aquí.",
    emptyDescription: "Todavía no hay registros de estudio.\nTus registros aparecerán aquí cuando empieces a estudiar vocabulario.",
    noDeckName: "Mazo sin nombre",
    delete: "Eliminar",
    deleteConfirm: "¿Seguro que quieres eliminar este registro de estudio?",
    deleteError: "No se pudo eliminar el registro de estudio.",
    minutes: "min",
    seconds: "s",
    time: "Tiempo",
    calendar: "CALENDAR",
    calendarTitle: "Calendario de estudio",
    prevMonth: "Mes anterior",
    nextMonth: "Mes siguiente",
    today: "Este mes",
    studiedDays: "días de estudio",
    clearFilter: "Mostrar todo",
  },
  ko: {
    eyebrow: "YOUR PROGRESS",
    title: "학습 기록",
    subtitle: "쌓아 온 학습을 돌아보기.",
    loading: "학습 기록을 불러오는 중...",
    loadError: "학습 기록을 불러올 수 없었습니다.",
    overview: "OVERVIEW",
    total: "합계",
    sessions: "세션",
    answered: "답변 수",
    questions: "문항",
    correct: "정답",
    incorrect: "오답",
    accuracy: "정답률",
    studyTime: "학습 시간",
    history: "HISTORY",
    historyTitle: "학습 이력",
    records: "건",
    emptyTitle: "여기서 시작해요.",
    emptyDescription: "아직 학습 기록이 없습니다.\n단어를 학습하면 여기에 기록됩니다.",
    noDeckName: "덱 이름 없음",
    delete: "삭제",
    deleteConfirm: "이 학습 기록을 삭제하시겠습니까?",
    deleteError: "학습 기록 삭제에 실패했습니다.",
    minutes: "분",
    seconds: "초",
    time: "시간",
    calendar: "CALENDAR",
    calendarTitle: "학습 캘린더",
    prevMonth: "이전 달",
    nextMonth: "다음 달",
    today: "이번 달",
    studiedDays: "일 학습",
    clearFilter: "모두 표시",
  },
  fr: {
    eyebrow: "YOUR PROGRESS",
    title: "Historique d'étude",
    subtitle: "Replongez dans tout ce que vous avez appris.",
    loading: "Chargement de l'historique...",
    loadError: "Impossible de charger l'historique d'étude.",
    overview: "OVERVIEW",
    total: "Total",
    sessions: "sessions",
    answered: "Réponses",
    questions: " questions",
    correct: "Correctes",
    incorrect: "Incorrectes",
    accuracy: "Taux de réussite",
    studyTime: "Temps d'étude",
    history: "HISTORY",
    historyTitle: "Historique",
    records: "entrées",
    emptyTitle: "Commencez ici.",
    emptyDescription: "Aucun enregistrement pour le moment.\nVos sessions apparaîtront ici dès que vous commencerez à étudier.",
    noDeckName: "Paquet sans nom",
    delete: "Supprimer",
    deleteConfirm: "Supprimer cet enregistrement d'étude ?",
    deleteError: "Échec de la suppression de l'enregistrement.",
    minutes: "min",
    seconds: "s",
    time: "Temps",
    calendar: "CALENDAR",
    calendarTitle: "Calendrier d'étude",
    prevMonth: "Mois précédent",
    nextMonth: "Mois suivant",
    today: "Ce mois-ci",
    studiedDays: "jours d'étude",
    clearFilter: "Tout afficher",
  },
  it: {
    eyebrow: "YOUR PROGRESS",
    title: "Registro di studio",
    subtitle: "Ripercorri tutto ciò che hai imparato.",
    loading: "Caricamento del registro di studio...",
    loadError: "Impossibile caricare il registro di studio.",
    overview: "OVERVIEW",
    total: "Totale",
    sessions: "sessioni",
    answered: "Risposte",
    questions: " domande",
    correct: "Corrette",
    incorrect: "Sbagliate",
    accuracy: "Percentuale di risposte corrette",
    studyTime: "Tempo di studio",
    history: "HISTORY",
    historyTitle: "Cronologia di studio",
    records: "registrazioni",
    emptyTitle: "Inizia da qui.",
    emptyDescription: "Non ci sono ancora registrazioni.\nLe tue sessioni appariranno qui quando inizierai a studiare.",
    noDeckName: "Mazzo senza nome",
    delete: "Elimina",
    deleteConfirm: "Eliminare questa registrazione di studio?",
    deleteError: "Eliminazione della registrazione non riuscita.",
    minutes: "min",
    seconds: "s",
    time: "Tempo",
    calendar: "CALENDAR",
    calendarTitle: "Calendario di studio",
    prevMonth: "Mese precedente",
    nextMonth: "Mese successivo",
    today: "Questo mese",
    studiedDays: "giorni di studio",
    clearFilter: "Mostra tutto",
  },
  pt: {
    eyebrow: "YOUR PROGRESS",
    title: "Registo de estudo",
    subtitle: "Reveja todo o seu progresso.",
    loading: "A carregar registos de estudo...",
    loadError: "Não foi possível carregar os registos de estudo.",
    overview: "OVERVIEW",
    total: "Total",
    sessions: "sessões",
    answered: "Respostas",
    questions: " perguntas",
    correct: "Certas",
    incorrect: "Erradas",
    accuracy: "Taxa de acerto",
    studyTime: "Tempo de estudo",
    history: "HISTORY",
    historyTitle: "Histórico de estudo",
    records: "registos",
    emptyTitle: "Comece por aqui.",
    emptyDescription: "Ainda não há registos de estudo.\nOs seus registos aparecerão aqui quando começar a estudar.",
    noDeckName: "Baralho sem nome",
    delete: "Eliminar",
    deleteConfirm: "Eliminar este registo de estudo?",
    deleteError: "Falha ao eliminar o registo de estudo.",
    minutes: "min",
    seconds: "s",
    time: "Tempo",
    calendar: "CALENDAR",
    calendarTitle: "Calendário de estudo",
    prevMonth: "Mês anterior",
    nextMonth: "Mês seguinte",
    today: "Este mês",
    studiedDays: "dias de estudo",
    clearFilter: "Mostrar tudo",
  },
  id: {
    eyebrow: "YOUR PROGRESS",
    title: "Catatan belajar",
    subtitle: "Lihat kembali semua yang telah Anda pelajari.",
    loading: "Memuat catatan belajar...",
    loadError: "Tidak dapat memuat catatan belajar.",
    overview: "OVERVIEW",
    total: "Total",
    sessions: "sesi",
    answered: "Jawaban",
    questions: " soal",
    correct: "Benar",
    incorrect: "Salah",
    accuracy: "Tingkat ketepatan",
    studyTime: "Waktu belajar",
    history: "HISTORY",
    historyTitle: "Riwayat belajar",
    records: "catatan",
    emptyTitle: "Mulai dari sini.",
    emptyDescription: "Belum ada catatan belajar.\nCatatan Anda akan muncul di sini setelah mulai belajar.",
    noDeckName: "Dek tanpa nama",
    delete: "Hapus",
    deleteConfirm: "Hapus catatan belajar ini?",
    deleteError: "Gagal menghapus catatan belajar.",
    minutes: "mnt",
    seconds: "dtk",
    time: "Waktu",
    calendar: "CALENDAR",
    calendarTitle: "Kalender belajar",
    prevMonth: "Bulan sebelumnya",
    nextMonth: "Bulan berikutnya",
    today: "Bulan ini",
    studiedDays: "hari belajar",
    clearFilter: "Tampilkan semua",
  },
  ig: {
    eyebrow: "YOUR PROGRESS",
    title: "Ndekọ mmụta",
    subtitle: "Cheta mmụta ị chịkọbara.",
    loading: "Na-ebudata ndekọ mmụta...",
    loadError: "Enweghị ike ibudata ndekọ mmụta.",
    overview: "OVERVIEW",
    total: "Ngụkọta",
    sessions: "nnọkọ",
    answered: "Azịza",
    questions: "ajụjụ",
    correct: "Ziri ezi",
    incorrect: "Ezighi ezi",
    accuracy: "Izi ezi",
    studyTime: "Oge mmụta",
    history: "HISTORY",
    historyTitle: "Akụkọ mmụta",
    records: "ndekọ",
    emptyTitle: "Malite ebe a.",
    emptyDescription: "Enweghị ndekọ mmụta ọ bụla.\nMgbe ị mụrụ okwu, a ga-edekọ ya ebe a.",
    noDeckName: "Enweghị aha ngwugwu",
    delete: "Hichapụ",
    deleteConfirm: "Ị chọrọ ihichapụ ndekọ mmụta a?",
    deleteError: "Ihichapụ ndekọ mmụta dara.",
    minutes: "nkeji",
    seconds: "sekọnd",
    time: "Oge",
    calendar: "CALENDAR",
    calendarTitle: "Kalenda mmụta",
    prevMonth: "Ọnwa gara aga",
    nextMonth: "Ọnwa na-abịa",
    today: "Ọnwa a",
    studiedDays: "ụbọchị mmụta",
    clearFilter: "Gosi niile",
  },
  "sv": {
    "eyebrow": "DINA FRAMSTEG",
    "title": "Studielogg",
    "subtitle": "Se tillbaka på allt du har lärt dig.",
    "loading": "Laddar studieloggen...",
    "loadError": "Det gick inte att ladda studieloggen.",
    "overview": "ÖVERSIKT",
    "total": "Totalt",
    "sessions": "pass",
    "answered": "Besvarade",
    "questions": " frågor",
    "correct": "Rätt",
    "incorrect": "Fel",
    "accuracy": "Träffsäkerhet",
    "studyTime": "Studietid",
    "history": "HISTORIK",
    "historyTitle": "Studiehistorik",
    "records": "poster",
    "emptyTitle": "Din resa börjar här.",
    "emptyDescription": "Inga studieposter ännu.\nDina poster visas här när du börjar studera.",
    "noDeckName": "Namnlös lek",
    "delete": "Ta bort",
    "deleteConfirm": "Är du säker på att du vill ta bort denna studiepost?",
    "deleteError": "Det gick inte att ta bort studieposten.",
    "minutes": "min",
    "seconds": "sek",
    "time": "Tid",
    "calendar": "KALENDER",
    "calendarTitle": "Studiekalender",
    "prevMonth": "Föregående månad",
    "nextMonth": "Nästa månad",
    "today": "Denna månad",
    "studiedDays": "studiedagar",
    "clearFilter": "Visa alla"
  },
  "nb": {
    "eyebrow": "FREMGANGEN DIN",
    "title": "Studielogg",
    "subtitle": "Se tilbake på alt du har lært.",
    "loading": "Laster studieloggen...",
    "loadError": "Kunne ikke laste studieloggen.",
    "overview": "OVERSIKT",
    "total": "Totalt",
    "sessions": "økter",
    "answered": "Besvart",
    "questions": " spørsmål",
    "correct": "Riktig",
    "incorrect": "Feil",
    "accuracy": "Treffsikkerhet",
    "studyTime": "Studietid",
    "history": "HISTORIKK",
    "historyTitle": "Studiehistorikk",
    "records": "poster",
    "emptyTitle": "Reisen din starter her.",
    "emptyDescription": "Ingen studieposter ennå.\nPostene dine vises her når du begynner å studere.",
    "noDeckName": "Navnløs stokk",
    "delete": "Slett",
    "deleteConfirm": "Er du sikker på at du vil slette denne studieposten?",
    "deleteError": "Kunne ikke slette studieposten.",
    "minutes": "min",
    "seconds": "sek",
    "time": "Tid",
    "calendar": "KALENDER",
    "calendarTitle": "Studiekalender",
    "prevMonth": "Forrige måned",
    "nextMonth": "Neste måned",
    "today": "Denne måneden",
    "studiedDays": "studiedager",
    "clearFilter": "Vis alle"
  },
  "da": {
    "eyebrow": "DINE FREMSKRIDT",
    "title": "Studielog",
    "subtitle": "Se tilbage på alt, du har lært.",
    "loading": "Indlæser studieloggen...",
    "loadError": "Kunne ikke indlæse studieloggen.",
    "overview": "OVERSIGT",
    "total": "I alt",
    "sessions": "sessioner",
    "answered": "Besvaret",
    "questions": " spørgsmål",
    "correct": "Rigtigt",
    "incorrect": "Forkert",
    "accuracy": "Træfsikkerhed",
    "studyTime": "Studietid",
    "history": "HISTORIK",
    "historyTitle": "Studiehistorik",
    "records": "poster",
    "emptyTitle": "Din rejse starter her.",
    "emptyDescription": "Ingen studieposter endnu.\nDine poster vises her, når du begynder at studere.",
    "noDeckName": "Navnløs bunke",
    "delete": "Slet",
    "deleteConfirm": "Er du sikker på, at du vil slette denne studiepost?",
    "deleteError": "Kunne ikke slette studieposten.",
    "minutes": "min.",
    "seconds": "sek.",
    "time": "Tid",
    "calendar": "KALENDER",
    "calendarTitle": "Studiekalender",
    "prevMonth": "Forrige måned",
    "nextMonth": "Næste måned",
    "today": "Denne måned",
    "studiedDays": "studiedage",
    "clearFilter": "Vis alle"
  },
  "fi": {
    "eyebrow": "EDISTYMISESI",
    "title": "Opiskeluloki",
    "subtitle": "Katso taaksepäin kaikkeen, mitä olet oppinut.",
    "loading": "Ladataan opiskelulokia...",
    "loadError": "Opiskelulokin lataaminen epäonnistui.",
    "overview": "YLEISKATSAUS",
    "total": "Yhteensä",
    "sessions": "istuntoa",
    "answered": "Vastattu",
    "questions": " kysymystä",
    "correct": "Oikein",
    "incorrect": "Väärin",
    "accuracy": "Tarkkuus",
    "studyTime": "Opiskeluaika",
    "history": "HISTORIA",
    "historyTitle": "Opiskeluhistoria",
    "records": "merkintää",
    "emptyTitle": "Matkasi alkaa täältä.",
    "emptyDescription": "Ei vielä opiskelumerkintöjä.\nMerkintäsi näkyvät täällä, kun aloitat opiskelun.",
    "noDeckName": "Nimetön pakka",
    "delete": "Poista",
    "deleteConfirm": "Haluatko varmasti poistaa tämän opiskelumerkinnän?",
    "deleteError": "Opiskelumerkinnän poistaminen epäonnistui.",
    "minutes": "min",
    "seconds": "s",
    "time": "Aika",
    "calendar": "KALENTERI",
    "calendarTitle": "Opiskelukalenteri",
    "prevMonth": "Edellinen kuukausi",
    "nextMonth": "Seuraava kuukausi",
    "today": "Tämä kuukausi",
    "studiedDays": "opiskelupäivää",
    "clearFilter": "Näytä kaikki"
  },
  "nl": {
    "eyebrow": "JOUW VOORTGANG",
    "title": "Studielogboek",
    "subtitle": "Kijk terug op alles wat je hebt geleerd.",
    "loading": "Studielogboek laden...",
    "loadError": "Studielogboek laden mislukt.",
    "overview": "OVERZICHT",
    "total": "Totaal",
    "sessions": "sessies",
    "answered": "Beantwoord",
    "questions": " vragen",
    "correct": "Juist",
    "incorrect": "Onjuist",
    "accuracy": "Nauwkeurigheid",
    "studyTime": "Studietijd",
    "history": "GESCHIEDENIS",
    "historyTitle": "Studiegeschiedenis",
    "records": "records",
    "emptyTitle": "Je reis begint hier.",
    "emptyDescription": "Nog geen studierecords.\nJe records verschijnen hier zodra je begint met studeren.",
    "noDeckName": "Naamloze stapel",
    "delete": "Verwijderen",
    "deleteConfirm": "Weet je zeker dat je dit studierecord wilt verwijderen?",
    "deleteError": "Dit studierecord verwijderen is mislukt.",
    "minutes": "min.",
    "seconds": "sec.",
    "time": "Tijd",
    "calendar": "KALENDER",
    "calendarTitle": "Studiekalender",
    "prevMonth": "Vorige maand",
    "nextMonth": "Volgende maand",
    "today": "Deze maand",
    "studiedDays": "studiedagen",
    "clearFilter": "Alles tonen"
  },
  "pl": {
    "eyebrow": "TWOJE POSTĘPY",
    "title": "Historia nauki",
    "subtitle": "Przypomnij sobie wszystko, co już umiesz.",
    "loading": "Ładowanie historii nauki...",
    "loadError": "Nie udało się załadować historii nauki.",
    "overview": "PRZEGLĄD",
    "total": "Razem",
    "sessions": "sesji",
    "answered": "Odpowiedziano",
    "questions": " pytań",
    "correct": "Dobrze",
    "incorrect": "Źle",
    "accuracy": "Trafność",
    "studyTime": "Czas nauki",
    "history": "HISTORIA",
    "historyTitle": "Historia nauki",
    "records": "rekordów",
    "emptyTitle": "Twoja podróż zaczyna się tutaj.",
    "emptyDescription": "Brak zapisów nauki.\nPojawią się tutaj, gdy zaczniesz się uczyć.",
    "noDeckName": "Zestaw bez nazwy",
    "delete": "Usuń",
    "deleteConfirm": "Czy na pewno chcesz usunąć ten zapis nauki?",
    "deleteError": "Nie udało się usunąć zapisu nauki.",
    "minutes": "min",
    "seconds": "s",
    "time": "Czas",
    "calendar": "KALENDARZ",
    "calendarTitle": "Kalendarz nauki",
    "prevMonth": "Poprzedni miesiąc",
    "nextMonth": "Następny miesiąc",
    "today": "Ten miesiąc",
    "studiedDays": "dni nauki",
    "clearFilter": "Pokaż wszystko"
  },
  "cs": {
    "eyebrow": "VÁŠ POKROK",
    "title": "Záznamy studia",
    "subtitle": "Ohlédněte se za vším, co jste se naučili.",
    "loading": "Načítání záznamů studia...",
    "loadError": "Záznamy studia se nepodařilo načíst.",
    "overview": "PŘEHLED",
    "total": "Celkem",
    "sessions": "sezení",
    "answered": "Zodpovězeno",
    "questions": " otázek",
    "correct": "Správně",
    "incorrect": "Nesprávně",
    "accuracy": "Úspěšnost",
    "studyTime": "Doba studia",
    "history": "HISTORIE",
    "historyTitle": "Historie studia",
    "records": "záznamů",
    "emptyTitle": "Vaše cesta začíná tady.",
    "emptyDescription": "Zatím žádné záznamy studia.\nJakmile začnete studovat, objeví se zde.",
    "noDeckName": "Balíček bez názvu",
    "delete": "Smazat",
    "deleteConfirm": "Opravdu chcete smazat tento záznam studia?",
    "deleteError": "Záznam studia se nepodařilo smazat.",
    "minutes": "min",
    "seconds": "s",
    "time": "Čas",
    "calendar": "KALENDÁŘ",
    "calendarTitle": "Studijní kalendář",
    "prevMonth": "Předchozí měsíc",
    "nextMonth": "Další měsíc",
    "today": "Tento měsíc",
    "studiedDays": "dnů studia",
    "clearFilter": "Zobrazit vše"
  },
  "ro": {
    "accuracy": "Precizie",
    "answered": "Răspunse",
    "calendar": "CALENDAR",
    "calendarTitle": "Calendar de studiu",
    "clearFilter": "Arată tot",
    "correct": "Corecte",
    "delete": "Șterge",
    "deleteConfirm": "Sigur vrei să ștergi această înregistrare de studiu?",
    "deleteError": "Înregistrarea de studiu nu a putut fi ștearsă.",
    "emptyDescription": "Încă nu ai înregistrări de studiu.\nÎnregistrările vor apărea aici după ce începi să studiezi.",
    "emptyTitle": "Călătoria ta începe aici.",
    "eyebrow": "PROGRESUL TĂU",
    "history": "ISTORIC",
    "historyTitle": "Istoric de studiu",
    "incorrect": "Greșite",
    "loadError": "Jurnalul de studiu nu a putut fi încărcat.",
    "loading": "Se încarcă jurnalul de studiu...",
    "minutes": "min",
    "nextMonth": "Luna următoare",
    "noDeckName": "Pachet fără titlu",
    "overview": "PREZENTARE GENERALĂ",
    "prevMonth": "Luna precedentă",
    "questions": " întrebări",
    "records": "înregistrări",
    "seconds": "sec",
    "sessions": "sesiuni",
    "studiedDays": "zile de studiu",
    "studyTime": "Timp de studiu",
    "subtitle": "Privește înapoi la tot ce ai învățat.",
    "time": "Timp",
    "title": "Jurnal de studiu",
    "today": "Luna aceasta",
    "total": "Total"
  },
  "hu": {
    "accuracy": "Pontosság",
    "answered": "Megválaszolt",
    "calendar": "NAPTÁR",
    "calendarTitle": "Tanulási naptár",
    "clearFilter": "Összes megjelenítése",
    "correct": "Helyes",
    "delete": "Törlés",
    "deleteConfirm": "Biztosan törlöd ezt a tanulási bejegyzést?",
    "deleteError": "Nem sikerült törölni a tanulási bejegyzést.",
    "emptyDescription": "Még nincsenek tanulási bejegyzések.\nBejegyzéseid itt jelennek meg, amint elkezdesz tanulni.",
    "emptyTitle": "Az utad itt kezdődik.",
    "eyebrow": "HALADÁSOD",
    "history": "ELŐZMÉNYEK",
    "historyTitle": "Tanulási előzmények",
    "incorrect": "Helytelen",
    "loadError": "Nem sikerült betölteni a tanulási naplót.",
    "loading": "Tanulási napló betöltése...",
    "minutes": "perc",
    "nextMonth": "Következő hónap",
    "noDeckName": "Névtelen csomag",
    "overview": "ÁTTEKINTÉS",
    "prevMonth": "Előző hónap",
    "questions": " kérdés",
    "records": "bejegyzés",
    "seconds": "mp",
    "sessions": "alkalom",
    "studiedDays": "tanulási nap",
    "studyTime": "Tanulási idő",
    "subtitle": "Nézz vissza mindarra, amit megtanultál.",
    "time": "Idő",
    "title": "Tanulási napló",
    "today": "Ez a hónap",
    "total": "Összesen"
  },
  "hr": {
    "eyebrow": "TVOJ NAPREDAK",
    "title": "Zapisi učenja",
    "subtitle": "Osvrni se na sve naučeno.",
    "loading": "Učitavanje zapisa učenja...",
    "loadError": "Učitavanje zapisa učenja nije uspjelo.",
    "overview": "PREGLED",
    "total": "Ukupno",
    "sessions": "sesija",
    "answered": "Odgovoreno",
    "questions": " pitanja",
    "correct": "Točno",
    "incorrect": "Netočno",
    "accuracy": "Točnost",
    "studyTime": "Vrijeme učenja",
    "history": "POVIJEST",
    "historyTitle": "Povijest učenja",
    "records": "zapisa",
    "emptyTitle": "Tvoje putovanje počinje ovdje.",
    "emptyDescription": "Još nema zapisa učenja.\nPojavit će se ovdje kad počneš učiti.",
    "noDeckName": "Set bez naziva",
    "delete": "Izbriši",
    "deleteConfirm": "Želiš li doista izbrisati ovaj zapis učenja?",
    "deleteError": "Brisanje zapisa učenja nije uspjelo.",
    "minutes": "min",
    "seconds": "s",
    "time": "Vrijeme",
    "calendar": "KALENDAR",
    "calendarTitle": "Kalendar učenja",
    "prevMonth": "Prethodni mjesec",
    "nextMonth": "Sljedeći mjesec",
    "today": "Ovaj mjesec",
    "studiedDays": "dana učenja",
    "clearFilter": "Prikaži sve"
  },
  "sr": {
    "eyebrow": "TVOJ NAPREDAK",
    "title": "Zapisi učenja",
    "subtitle": "Osvrni se na sve što je naučeno.",
    "loading": "Učitavanje zapisa učenja...",
    "loadError": "Učitavanje zapisa učenja nije uspelo.",
    "overview": "PREGLED",
    "total": "Ukupno",
    "sessions": "sesija",
    "answered": "Odgovoreno",
    "questions": " pitanja",
    "correct": "Tačno",
    "incorrect": "Netačno",
    "accuracy": "Tačnost",
    "studyTime": "Vreme učenja",
    "history": "ISTORIJA",
    "historyTitle": "Istorija učenja",
    "records": "zapisa",
    "emptyTitle": "Tvoje putovanje počinje ovde.",
    "emptyDescription": "Još nema zapisa učenja.\nPojaviće se ovde kada počneš da učiš.",
    "noDeckName": "Set bez naziva",
    "delete": "Obriši",
    "deleteConfirm": "Da li zaista želiš da obrišeš ovaj zapis učenja?",
    "deleteError": "Brisanje zapisa učenja nije uspelo.",
    "minutes": "min",
    "seconds": "s",
    "time": "Vreme",
    "calendar": "KALENDAR",
    "calendarTitle": "Kalendar učenja",
    "prevMonth": "Prethodni mesec",
    "nextMonth": "Sledeći mesec",
    "today": "Ovaj mesec",
    "studiedDays": "dana učenja",
    "clearFilter": "Prikaži sve"
  },
  "bg": {
    "accuracy": "Точност",
    "answered": "Отговорени",
    "calendar": "КАЛЕНДАР",
    "calendarTitle": "Календар на ученето",
    "clearFilter": "Покажи всички",
    "correct": "Верни",
    "delete": "Изтрий",
    "deleteConfirm": "Сигурен ли си, че искаш да изтриеш този запис за учене?",
    "deleteError": "Записът за учене не можа да се изтрие.",
    "emptyDescription": "Все още няма записи за учене.\nЗаписите ти ще се появят тук, щом започнеш да учиш.",
    "emptyTitle": "Твоето пътешествие започва тук.",
    "eyebrow": "ТВОЯТ НАПРЕДЪК",
    "history": "ИСТОРИЯ",
    "historyTitle": "История на ученето",
    "incorrect": "Грешни",
    "loadError": "Дневникът на ученето не можа да се зареди.",
    "loading": "Зареждане на дневника на ученето...",
    "minutes": "мин",
    "nextMonth": "Следващ месец",
    "noDeckName": "Комплект без заглавие",
    "overview": "ОБЗОР",
    "prevMonth": "Предишен месец",
    "questions": " въпроса",
    "records": "записа",
    "seconds": "сек",
    "sessions": "сесии",
    "studiedDays": "дни учене",
    "studyTime": "Време за учене",
    "subtitle": "Погледни назад към всичко научено.",
    "time": "Време",
    "title": "Дневник на ученето",
    "today": "Този месец",
    "total": "Общо"
  },
  "sk": {
    "eyebrow": "VÁŠ POKROK",
    "title": "Záznamy štúdia",
    "subtitle": "Obzrite sa za všetkým, čo ste sa naučili.",
    "loading": "Načítavajú sa záznamy štúdia...",
    "loadError": "Záznamy štúdia sa nepodarilo načítať.",
    "overview": "PREHĽAD",
    "total": "Spolu",
    "sessions": "sedení",
    "answered": "Zodpovedané",
    "questions": " otázok",
    "correct": "Správne",
    "incorrect": "Nesprávne",
    "accuracy": "Úspešnosť",
    "studyTime": "Čas štúdia",
    "history": "HISTÓRIA",
    "historyTitle": "História štúdia",
    "records": "záznamov",
    "emptyTitle": "Vaša cesta sa začína tu.",
    "emptyDescription": "Zatiaľ žiadne záznamy štúdia.\nKeď začnete študovať, objavia sa tu.",
    "noDeckName": "Balíček bez názvu",
    "delete": "Vymazať",
    "deleteConfirm": "Naozaj chcete vymazať tento záznam štúdia?",
    "deleteError": "Záznam štúdia sa nepodarilo vymazať.",
    "minutes": "min",
    "seconds": "s",
    "time": "Čas",
    "calendar": "KALENDÁR",
    "calendarTitle": "Študijný kalendár",
    "prevMonth": "Predchádzajúci mesiac",
    "nextMonth": "Ďalší mesiac",
    "today": "Tento mesiac",
    "studiedDays": "dní štúdia",
    "clearFilter": "Zobraziť všetko"
  },
  "lt": {
    "eyebrow": "JŪSŲ PAŽANGA",
    "title": "Mokymosi įrašai",
    "subtitle": "Pažvelkite į viską, ką išmokote.",
    "loading": "Kraunami mokymosi įrašai...",
    "loadError": "Nepavyko įkelti mokymosi įrašų.",
    "overview": "APŽVALGA",
    "total": "Iš viso",
    "sessions": "sesijos",
    "answered": "Atsakyta",
    "questions": " klausimų",
    "correct": "Teisinga",
    "incorrect": "Neteisinga",
    "accuracy": "Tikslumas",
    "studyTime": "Mokymosi laikas",
    "history": "ISTORIJA",
    "historyTitle": "Mokymosi istorija",
    "records": "įrašai",
    "emptyTitle": "Jūsų kelionė prasideda čia.",
    "emptyDescription": "Dar nėra mokymosi įrašų.\nPradėjus mokytis, įrašai atsiras čia.",
    "noDeckName": "Rinkinys be pavadinimo",
    "delete": "Ištrinti",
    "deleteConfirm": "Ar tikrai norite ištrinti šį mokymosi įrašą?",
    "deleteError": "Nepavyko ištrinti mokymosi įrašo.",
    "minutes": "min.",
    "seconds": "sek.",
    "time": "Laikas",
    "calendar": "KALENDORIUS",
    "calendarTitle": "Mokymosi kalendorius",
    "prevMonth": "Ankstesnis mėnuo",
    "nextMonth": "Kitas mėnuo",
    "today": "Šis mėnuo",
    "studiedDays": "mokymosi dienos",
    "clearFilter": "Rodyti visus"
  },
  "lv": {
    "eyebrow": "JŪSU PROGRESS",
    "title": "Mācību ieraksti",
    "subtitle": "Atskatieties uz visu apgūto.",
    "loading": "Ielādē mācību ierakstus...",
    "loadError": "Neizdevās ielādēt mācību ierakstus.",
    "overview": "PĀRSKATS",
    "total": "Kopā",
    "sessions": "sesijas",
    "answered": "Atbildēts",
    "questions": " jautājumu",
    "correct": "Pareizi",
    "incorrect": "Nepareizi",
    "accuracy": "Precizitāte",
    "studyTime": "Mācību laiks",
    "history": "VĒSTURE",
    "historyTitle": "Mācību vēsture",
    "records": "ieraksti",
    "emptyTitle": "Jūsu ceļš sākas šeit.",
    "emptyDescription": "Vēl nav mācību ierakstu.\nKad sāksiet mācīties, ieraksti parādīsies šeit.",
    "noDeckName": "Komplekts bez nosaukuma",
    "delete": "Dzēst",
    "deleteConfirm": "Vai tiešām vēlaties dzēst šo mācību ierakstu?",
    "deleteError": "Neizdevās dzēst mācību ierakstu.",
    "minutes": "min.",
    "seconds": "sek.",
    "time": "Laiks",
    "calendar": "KALENDĀRS",
    "calendarTitle": "Mācību kalendārs",
    "prevMonth": "Iepriekšējais mēnesis",
    "nextMonth": "Nākamais mēnesis",
    "today": "Šis mēnesis",
    "studiedDays": "mācību dienas",
    "clearFilter": "Rādīt visus"
  },
  "et": {
    "eyebrow": "SINU EDENEMINE",
    "title": "Õppimise kirjed",
    "subtitle": "Vaata tagasi kõigele õpitule.",
    "loading": "Õppimise kirjete laadimine...",
    "loadError": "Õppimise kirjeid ei saanud laadida.",
    "overview": "ÜLEVAADE",
    "total": "Kokku",
    "sessions": "seanssi",
    "answered": "Vastatud",
    "questions": " küsimust",
    "correct": "Õige",
    "incorrect": "Vale",
    "accuracy": "Täpsus",
    "studyTime": "Õppimisaeg",
    "history": "AJALUGU",
    "historyTitle": "Õppimise ajalugu",
    "records": "kirjet",
    "emptyTitle": "Sinu teekond algab siit.",
    "emptyDescription": "Õppimise kirjeid veel pole.\nKui alustad õppimist, ilmuvad kirjed siia.",
    "noDeckName": "Nimetu pakk",
    "delete": "Kustuta",
    "deleteConfirm": "Kas oled kindel, et soovid selle õppimise kirje kustutada?",
    "deleteError": "Õppimise kirjet ei saanud kustutada.",
    "minutes": "min",
    "seconds": "sek",
    "time": "Aeg",
    "calendar": "KALENDER",
    "calendarTitle": "Õpikalender",
    "prevMonth": "Eelmine kuu",
    "nextMonth": "Järgmine kuu",
    "today": "See kuu",
    "studiedDays": "õppepäeva",
    "clearFilter": "Näita kõiki"
  },
  "is": {
    "eyebrow": "FRAMVINDA ÞÍN",
    "title": "Námsfærslur",
    "subtitle": "Líttu til baka á allt sem þú hefur lært.",
    "loading": "Hleður námsfærslum...",
    "loadError": "Ekki tókst að hlaða námsfærslum.",
    "overview": "YFIRLIT",
    "total": "Samtals",
    "sessions": "lotur",
    "answered": "Svarað",
    "questions": " spurningar",
    "correct": "Rétt",
    "incorrect": "Rangt",
    "accuracy": "Nákvæmni",
    "studyTime": "Námstími",
    "history": "SAGA",
    "historyTitle": "Námssaga",
    "records": "færslur",
    "emptyTitle": "Ferðalagið þitt hefst hér.",
    "emptyDescription": "Engar námsfærslur enn.\nFærslurnar þínar birtast hér þegar þú byrjar að læra.",
    "noDeckName": "Stokkur án heitis",
    "delete": "Eyða",
    "deleteConfirm": "Ertu viss um að þú viljir eyða þessari námsfærslu?",
    "deleteError": "Ekki tókst að eyða námsfærslunni.",
    "minutes": "mín.",
    "seconds": "sek.",
    "time": "Tími",
    "calendar": "DAGATAL",
    "calendarTitle": "Námsdagatal",
    "prevMonth": "Fyrri mánuður",
    "nextMonth": "Næsti mánuður",
    "today": "Þessi mánuður",
    "studiedDays": "námsdagar",
    "clearFilter": "Sýna allt"
  },
  "ca": {
    "accuracy": "Precisió",
    "answered": "Respostes",
    "calendar": "CALENDARI",
    "calendarTitle": "Calendari d'estudi",
    "clearFilter": "Mostra-ho tot",
    "correct": "Correctes",
    "delete": "Suprimeix",
    "deleteConfirm": "Segur que vols suprimir aquest registre d'estudi?",
    "deleteError": "No s'ha pogut suprimir el registre d'estudi.",
    "emptyDescription": "Encara no hi ha registres d'estudi.\nEls teus registres apareixeran aquí quan comencis a estudiar.",
    "emptyTitle": "El teu viatge comença aquí.",
    "eyebrow": "EL TEU PROGRÉS",
    "history": "HISTORIAL",
    "historyTitle": "Historial d'estudi",
    "incorrect": "Incorrectes",
    "loadError": "No s'ha pogut carregar el registre d'estudi.",
    "loading": "S'està carregant el registre d'estudi...",
    "minutes": "min",
    "nextMonth": "Mes següent",
    "noDeckName": "Mall sense títol",
    "overview": "VISIÓ GENERAL",
    "prevMonth": "Mes anterior",
    "questions": " preguntes",
    "records": "registres",
    "seconds": "s",
    "sessions": "sessions",
    "studiedDays": "dies d'estudi",
    "studyTime": "Temps d'estudi",
    "subtitle": "Repasa tot el que has après.",
    "time": "Temps",
    "title": "Registre d'estudi",
    "today": "Aquest mes",
    "total": "Total"
  },
  "el": {
    "accuracy": "Ακρίβεια",
    "answered": "Απαντημένες",
    "calendar": "ΗΜΕΡΟΛΟΓΙΟ",
    "calendarTitle": "Ημερολόγιο μελέτης",
    "clearFilter": "Εμφάνιση όλων",
    "correct": "Σωστές",
    "delete": "Διαγραφή",
    "deleteConfirm": "Σίγουρα θέλεις να διαγράψεις αυτή την εγγραφή μελέτης;",
    "deleteError": "Δεν ήταν δυνατή η διαγραφή της εγγραφής μελέτης.",
    "emptyDescription": "Δεν υπάρχουν ακόμα εγγραφές μελέτης.\nΟι εγγραφές σου θα εμφανιστούν εδώ μόλις ξεκινήσεις να μελετάς.",
    "emptyTitle": "Το ταξίδι σου ξεκινά εδώ.",
    "eyebrow": "Η ΠΡΟΟΔΟΣ ΣΟΥ",
    "history": "ΙΣΤΟΡΙΚΟ",
    "historyTitle": "Ιστορικό μελέτης",
    "incorrect": "Λάθος",
    "loadError": "Δεν ήταν δυνατή η φόρτωση του ημερολογίου μελέτης.",
    "loading": "Φόρτωση ημερολογίου μελέτης...",
    "minutes": "λεπτά",
    "nextMonth": "Επόμενος μήνας",
    "noDeckName": "Σετ χωρίς τίτλο",
    "overview": "ΕΠΙΣΚΟΠΗΣΗ",
    "prevMonth": "Προηγούμενος μήνας",
    "questions": " ερωτήσεις",
    "records": "εγγραφές",
    "seconds": "δευτ.",
    "sessions": "συνεδρίες",
    "studiedDays": "ημέρες μελέτης",
    "studyTime": "Χρόνος μελέτης",
    "subtitle": "Κοίτα πίσω όλα όσα έμαθες.",
    "time": "Χρόνος",
    "title": "Ημερολόγιο μελέτης",
    "today": "Αυτός ο μήνας",
    "total": "Σύνολο"
  },
  "tr": {
    "eyebrow": "İLERLEMENİZ",
    "title": "Çalışma Kayıtları",
    "subtitle": "Öğrendiklerinizin tümüne geri bakın.",
    "loading": "Çalışma kayıtları yükleniyor...",
    "loadError": "Çalışma kayıtları yüklenemedi.",
    "overview": "GENEL BAKIŞ",
    "total": "Toplam",
    "sessions": "oturum",
    "answered": "Cevaplandı",
    "questions": " soru",
    "correct": "Doğru",
    "incorrect": "Yanlış",
    "accuracy": "Doğruluk",
    "studyTime": "Çalışma Süresi",
    "history": "GEÇMİŞ",
    "historyTitle": "Çalışma Geçmişi",
    "records": "kayıt",
    "emptyTitle": "Yolculuğunuz burada başlıyor.",
    "emptyDescription": "Henüz çalışma kaydı yok.\nÇalışmaya başladığınızda kayıtlarınız burada görünecek.",
    "noDeckName": "Adsız Deste",
    "delete": "Sil",
    "deleteConfirm": "Bu çalışma kaydını silmek istediğinizden emin misiniz?",
    "deleteError": "Çalışma kaydı silinemedi.",
    "minutes": "dk",
    "seconds": "sn",
    "time": "Süre",
    "calendar": "TAKVİM",
    "calendarTitle": "Çalışma Takvimi",
    "prevMonth": "Önceki ay",
    "nextMonth": "Sonraki ay",
    "today": "Bu ay",
    "studiedDays": "çalışma günü",
    "clearFilter": "Tümünü göster"
  },
  "ru": {
    "eyebrow": "ВАШ ПРОГРЕСС",
    "title": "Записи учёбы",
    "subtitle": "Посмотрите на всё, что вы выучили.",
    "loading": "Загрузка записей учёбы...",
    "loadError": "Не удалось загрузить записи учёбы.",
    "overview": "ОБЗОР",
    "total": "Всего",
    "sessions": "сессий",
    "answered": "Отвечено",
    "questions": " вопросов",
    "correct": "Правильно",
    "incorrect": "Неправильно",
    "accuracy": "Точность",
    "studyTime": "Время учёбы",
    "history": "ИСТОРИЯ",
    "historyTitle": "История учёбы",
    "records": "записей",
    "emptyTitle": "Ваш путь начинается здесь.",
    "emptyDescription": "Записей учёбы пока нет.\nОни появятся здесь, когда вы начнёте учиться.",
    "noDeckName": "Колода без названия",
    "delete": "Удалить",
    "deleteConfirm": "Удалить эту запись учёбы?",
    "deleteError": "Не удалось удалить запись учёбы.",
    "minutes": "мин",
    "seconds": "сек",
    "time": "Время",
    "calendar": "КАЛЕНДАРЬ",
    "calendarTitle": "Календарь учёбы",
    "prevMonth": "Предыдущий месяц",
    "nextMonth": "Следующий месяц",
    "today": "Этот месяц",
    "studiedDays": "дней учёбы",
    "clearFilter": "Показать всё"
  },
  "uk": {
    "eyebrow": "ВАШ ПРОГРЕС",
    "title": "Записи навчання",
    "subtitle": "Погляньте на все, що ви вивчили.",
    "loading": "Завантаження записів навчання...",
    "loadError": "Не вдалося завантажити записи навчання.",
    "overview": "ОГЛЯД",
    "total": "Всього",
    "sessions": "сесій",
    "answered": "Відповіли",
    "questions": " питань",
    "correct": "Правильно",
    "incorrect": "Неправильно",
    "accuracy": "Точність",
    "studyTime": "Час навчання",
    "history": "ІСТОРІЯ",
    "historyTitle": "Історія навчання",
    "records": "записів",
    "emptyTitle": "Ваша подорож починається тут.",
    "emptyDescription": "Записів навчання ще немає.\nВони з’являться тут, коли ви почнете навчатися.",
    "noDeckName": "Колода без назви",
    "delete": "Видалити",
    "deleteConfirm": "Видалити цей запис навчання?",
    "deleteError": "Не вдалося видалити запис навчання.",
    "minutes": "хв",
    "seconds": "сек",
    "time": "Час",
    "calendar": "КАЛЕНДАР",
    "calendarTitle": "Календар навчання",
    "prevMonth": "Попередній місяць",
    "nextMonth": "Наступний місяць",
    "today": "Цей місяць",
    "studiedDays": "днів навчання",
    "clearFilter": "Показати все"
  },
  "ar": {
    "eyebrow": "تقدمك",
    "title": "سجلات الدراسة",
    "subtitle": "انظر إلى كل ما تعلمته.",
    "loading": "جارٍ تحميل سجلات الدراسة...",
    "loadError": "فشل تحميل سجلات الدراسة.",
    "overview": "نظرة عامة",
    "total": "المجموع",
    "sessions": "جلسة",
    "answered": "تمت الإجابة",
    "questions": " سؤال",
    "correct": "صحيح",
    "incorrect": "غير صحيح",
    "accuracy": "الدقة",
    "studyTime": "وقت الدراسة",
    "history": "السجل",
    "historyTitle": "سجل الدراسة",
    "records": "سجل",
    "emptyTitle": "رحلتك تبدأ هنا.",
    "emptyDescription": "لا سجلات دراسة بعد.\nستظهر سجلاتك هنا بمجرد أن تبدأ الدراسة.",
    "noDeckName": "مجموعة بلا عنوان",
    "delete": "حذف",
    "deleteConfirm": "هل أنت متأكد من حذف سجل الدراسة هذا؟",
    "deleteError": "فشل حذف سجل الدراسة.",
    "minutes": "دقيقة",
    "seconds": "ثانية",
    "time": "الوقت",
    "calendar": "التقويم",
    "calendarTitle": "تقويم الدراسة",
    "prevMonth": "الشهر السابق",
    "nextMonth": "الشهر التالي",
    "today": "هذا الشهر",
    "studiedDays": "يوم دراسة",
    "clearFilter": "عرض الكل"
  },
  "hi": {
    "accuracy": "सटीकता",
    "answered": "उत्तर दिए",
    "calendar": "कैलेंडर",
    "calendarTitle": "अध्ययन कैलेंडर",
    "clearFilter": "सभी दिखाएँ",
    "correct": "सही",
    "delete": "हटाएँ",
    "deleteConfirm": "क्या आप वाकई यह अध्ययन रिकॉर्ड हटाना चाहते हैं?",
    "deleteError": "अध्ययन रिकॉर्ड हटाया नहीं जा सका।",
    "emptyDescription": "अभी कोई अध्ययन रिकॉर्ड नहीं।\nपढ़ाई शुरू करने पर रिकॉर्ड यहाँ दिखेंगे।",
    "emptyTitle": "आपकी यात्रा यहीं से शुरू होती है।",
    "eyebrow": "आपकी प्रगति",
    "history": "इतिहास",
    "historyTitle": "अध्ययन इतिहास",
    "incorrect": "गलत",
    "loadError": "अध्ययन रिकॉर्ड लोड नहीं हुए।",
    "loading": "अध्ययन रिकॉर्ड लोड हो रहे हैं...",
    "minutes": "मिनट",
    "nextMonth": "अगला महीना",
    "noDeckName": "बिना नाम का डेक",
    "overview": "सारांश",
    "prevMonth": "पिछला महीना",
    "questions": " प्रश्न",
    "records": "रिकॉर्ड",
    "seconds": "सेकंड",
    "sessions": "सत्र",
    "studiedDays": "पढ़ाई के दिन",
    "studyTime": "अध्ययन समय",
    "subtitle": "जो कुछ सीखा, उसे फिर देखें।",
    "time": "समय",
    "title": "अध्ययन रिकॉर्ड",
    "today": "यह महीना",
    "total": "कुल"
  },
  "bn": {
    "accuracy": "নির্ভুলতা",
    "answered": "উত্তর দিয়েছেন",
    "calendar": "ক্যালেন্ডার",
    "calendarTitle": "পড়ার ক্যালেন্ডার",
    "clearFilter": "সব দেখান",
    "correct": "সঠিক",
    "delete": "মুছুন",
    "deleteConfirm": "সত্যিই এই পড়ার রেকর্ড মুছবেন?",
    "deleteError": "পড়ার রেকর্ড মোছা ব্যর্থ।",
    "emptyDescription": "এখনো কোনো পড়ার রেকর্ড নেই।\nপড়া শুরু করলে রেকর্ড এখানে দেখা যাবে।",
    "emptyTitle": "আপনার যাত্রা এখান থেকে শুরু।",
    "eyebrow": "আপনার অগ্রগতি",
    "history": "ইতিহাস",
    "historyTitle": "পড়ার ইতিহাস",
    "incorrect": "ভুল",
    "loadError": "পড়ার রেকর্ড লোড ব্যর্থ।",
    "loading": "পড়ার রেকর্ড লোড হচ্ছে...",
    "minutes": "মিনিট",
    "nextMonth": "পরের মাস",
    "noDeckName": "নামহীন ডেক",
    "overview": "সংক্ষিপ্ত বিবরণ",
    "prevMonth": "আগের মাস",
    "questions": " প্রশ্ন",
    "records": "রেকর্ড",
    "seconds": "সেকেন্ড",
    "sessions": "সেশন",
    "studiedDays": "পড়ার দিন",
    "studyTime": "পড়ার সময়",
    "subtitle": "যা শিখেছেন, ফিরে দেখুন।",
    "time": "সময়",
    "title": "পড়ার রেকর্ড",
    "today": "এই মাস",
    "total": "মোট"
  },
  "ur": {
    "eyebrow": "آپ کی پیش رفت",
    "title": "مطالعے کے ریکارڈز",
    "subtitle": "جو کچھ آپ نے سیکھا ہے اسے واپس دیکھیں۔",
    "loading": "مطالعے کے ریکارڈز لوڈ ہو رہے ہیں...",
    "loadError": "مطالعے کے ریکارڈز لوڈ نہیں ہو سکے۔",
    "overview": "جائزہ",
    "total": "کل",
    "sessions": "سیشنز",
    "answered": "جواب دیا گیا",
    "questions": " سوالات",
    "correct": "درست",
    "incorrect": "غلط",
    "accuracy": "درستگی",
    "studyTime": "مطالعے کا وقت",
    "history": "تاریخ",
    "historyTitle": "مطالعے کی تاریخ",
    "records": "ریکارڈز",
    "emptyTitle": "آپ کا سفر یہاں سے شروع ہوتا ہے۔",
    "emptyDescription": "ابھی مطالعے کا کوئی ریکارڈ نہیں۔\nمطالعہ شروع کرتے ہی آپ کے ریکارڈز یہاں نظر آئیں گے۔",
    "noDeckName": "بے عنوان ڈیک",
    "delete": "حذف کریں",
    "deleteConfirm": "کیا آپ واقعی یہ مطالعے کا ریکارڈ حذف کرنا چاہتے ہیں؟",
    "deleteError": "مطالعے کا ریکارڈ حذف نہیں ہو سکا۔",
    "minutes": "منٹ",
    "seconds": "سیکنڈ",
    "time": "وقت",
    "calendar": "کیلنڈر",
    "calendarTitle": "مطالعے کا کیلنڈر",
    "prevMonth": "پچھلا مہینہ",
    "nextMonth": "اگلا مہینہ",
    "today": "یہ مہینہ",
    "studiedDays": "مطالعے کے دن",
    "clearFilter": "سب دکھائیں"
  },
  "fa": {
    "eyebrow": "پیشرفت شما",
    "title": "رکوردهای مطالعه",
    "subtitle": "به همه چیزهایی که یاد گرفته‌اید نگاه کنید.",
    "loading": "در حال بارگذاری رکوردهای مطالعه...",
    "loadError": "بارگذاری رکوردهای مطالعه ناموفق بود.",
    "overview": "نمای کلی",
    "total": "مجموع",
    "sessions": "جلسه",
    "answered": "پاسخ داده شد",
    "questions": " پرسش",
    "correct": "درست",
    "incorrect": "نادرست",
    "accuracy": "دقت",
    "studyTime": "زمان مطالعه",
    "history": "سابقه",
    "historyTitle": "سابقه مطالعه",
    "records": "رکورد",
    "emptyTitle": "سفر شما از اینجا شروع می‌شود.",
    "emptyDescription": "هنوز رکورد مطالعه‌ای نیست.\nبا شروع مطالعه، رکوردهایتان اینجا ظاهر می‌شوند.",
    "noDeckName": "دسته بدون عنوان",
    "delete": "حذف",
    "deleteConfirm": "مطمئنید که می‌خواهید این رکورد مطالعه را حذف کنید؟",
    "deleteError": "حذف رکورد مطالعه ناموفق بود.",
    "minutes": "دقیقه",
    "seconds": "ثانیه",
    "time": "زمان",
    "calendar": "تقویم",
    "calendarTitle": "تقویم مطالعه",
    "prevMonth": "ماه قبل",
    "nextMonth": "ماه بعد",
    "today": "این ماه",
    "studiedDays": "روز مطالعه",
    "clearFilter": "نمایش همه"
  },
  "he": {
    "accuracy": "דיוק",
    "answered": "נענו",
    "calendar": "לוח שנה",
    "calendarTitle": "לוח שנה ללימוד",
    "clearFilter": "הצגת הכול",
    "correct": "נכון",
    "delete": "מחיקה",
    "deleteConfirm": "למחוק את רישום הלימוד הזה?",
    "deleteError": "מחיקת רישום הלימוד נכשלה.",
    "emptyDescription": "עדיין אין רישומי לימוד.\nהרישומים יופיעו כאן כשתתחיל ללמוד.",
    "emptyTitle": "המסע שלך מתחיל כאן.",
    "eyebrow": "ההתקדמות שלך",
    "history": "היסטוריה",
    "historyTitle": "היסטוריית לימוד",
    "incorrect": "לא נכון",
    "loadError": "טעינת רישומי הלימוד נכשלה.",
    "loading": "טוען רישומי לימוד...",
    "minutes": "דק׳",
    "nextMonth": "החודש הבא",
    "noDeckName": "חפיסה ללא שם",
    "overview": "סקירה",
    "prevMonth": "החודש הקודם",
    "questions": " שאלות",
    "records": "רישומים",
    "seconds": "שנ׳",
    "sessions": "מפגשים",
    "studiedDays": "ימי לימוד",
    "studyTime": "זמן לימוד",
    "subtitle": "מבט לאחור על כל מה שלמדת.",
    "time": "זמן",
    "title": "רישומי לימוד",
    "today": "החודש",
    "total": "סך הכול"
  },
  "th": {
    "accuracy": "ความแม่นยำ",
    "answered": "ตอบแล้ว",
    "calendar": "ปฏิทิน",
    "calendarTitle": "ปฏิทินการเรียน",
    "clearFilter": "แสดงทั้งหมด",
    "correct": "ถูกต้อง",
    "delete": "ลบ",
    "deleteConfirm": "แน่ใจหรือไม่ว่าต้องการลบบันทึกการเรียนนี้?",
    "deleteError": "ลบบันทึกการเรียนล้มเหลว",
    "emptyDescription": "ยังไม่มีบันทึกการเรียน\nบันทึกจะปรากฏที่นี่เมื่อคุณเริ่มเรียน",
    "emptyTitle": "เส้นทางของคุณเริ่มที่นี่",
    "eyebrow": "ความก้าวหน้าของคุณ",
    "history": "ประวัติ",
    "historyTitle": "ประวัติการเรียน",
    "incorrect": "ไม่ถูกต้อง",
    "loadError": "โหลดบันทึกการเรียนล้มเหลว",
    "loading": "กำลังโหลดบันทึกการเรียน...",
    "minutes": "นาที",
    "nextMonth": "เดือนถัดไป",
    "noDeckName": "ชุดไม่มีชื่อ",
    "overview": "ภาพรวม",
    "prevMonth": "เดือนก่อน",
    "questions": " ข้อ",
    "records": "รายการ",
    "seconds": "วินาที",
    "sessions": "เซสชัน",
    "studiedDays": "วันเรียน",
    "studyTime": "เวลาเรียน",
    "subtitle": "ย้อนดูทุกอย่างที่คุณเรียนมา",
    "time": "เวลา",
    "title": "บันทึกการเรียน",
    "today": "เดือนนี้",
    "total": "รวม"
  },
  "vi": {
    "accuracy": "Độ chính xác",
    "answered": "Đã trả lời",
    "calendar": "LỊCH",
    "calendarTitle": "Lịch học",
    "clearFilter": "Hiển thị tất cả",
    "correct": "Đúng",
    "delete": "Xóa",
    "deleteConfirm": "Bạn có chắc muốn xóa hồ sơ học này không?",
    "deleteError": "Xóa hồ sơ học thất bại.",
    "emptyDescription": "Chưa có hồ sơ học tập.\nHồ sơ sẽ xuất hiện tại đây khi bạn bắt đầu học.",
    "emptyTitle": "Hành trình của bạn bắt đầu tại đây.",
    "eyebrow": "TIẾN ĐỘ CỦA BẠN",
    "history": "LỊCH SỬ",
    "historyTitle": "Lịch sử học",
    "incorrect": "Sai",
    "loadError": "Tải hồ sơ học tập thất bại.",
    "loading": "Đang tải hồ sơ học tập...",
    "minutes": "phút",
    "nextMonth": "Tháng sau",
    "noDeckName": "Bộ chưa đặt tên",
    "overview": "TỔNG QUAN",
    "prevMonth": "Tháng trước",
    "questions": " câu hỏi",
    "records": "bản ghi",
    "seconds": "giây",
    "sessions": "phiên",
    "studiedDays": "ngày học",
    "studyTime": "Thời gian học",
    "subtitle": "Nhìn lại mọi điều bạn đã học.",
    "time": "Thời gian",
    "title": "Hồ sơ học tập",
    "today": "Tháng này",
    "total": "Tổng"
  },
  "ms": {
    "eyebrow": "KEMAJUAN ANDA",
    "title": "Rekod Pembelajaran",
    "subtitle": "Lihat semula semua yang telah anda pelajari.",
    "loading": "Memuatkan rekod pembelajaran...",
    "loadError": "Gagal memuatkan rekod pembelajaran.",
    "overview": "GAMBARAN KESELURUHAN",
    "total": "Jumlah",
    "sessions": "sesi",
    "answered": "Dijawab",
    "questions": " soalan",
    "correct": "Betul",
    "incorrect": "Salah",
    "accuracy": "Ketepatan",
    "studyTime": "Masa Belajar",
    "history": "SEJARAH",
    "historyTitle": "Sejarah Pembelajaran",
    "records": "rekod",
    "emptyTitle": "Perjalanan anda bermula di sini.",
    "emptyDescription": "Belum ada rekod pembelajaran.\nRekod anda akan muncul di sini sebaik anda mula belajar.",
    "noDeckName": "Dek Tanpa Tajuk",
    "delete": "Padam",
    "deleteConfirm": "Adakah anda pasti mahu memadam rekod pembelajaran ini?",
    "deleteError": "Gagal memadam rekod pembelajaran.",
    "minutes": "min",
    "seconds": "saat",
    "time": "Masa",
    "calendar": "KALENDAR",
    "calendarTitle": "Kalendar Pembelajaran",
    "prevMonth": "Bulan sebelumnya",
    "nextMonth": "Bulan seterusnya",
    "today": "Bulan ini",
    "studiedDays": "hari belajar",
    "clearFilter": "Tunjuk semua"
  },
  "fil": {
    "eyebrow": "ANG IYONG PROGRESO",
    "title": "Mga Rekord ng Pag-aaral",
    "subtitle": "Balikan ang lahat ng natutunan mo.",
    "loading": "Naglo-load ng mga rekord ng pag-aaral...",
    "loadError": "Nabigong i-load ang mga rekord ng pag-aaral.",
    "overview": "PANGKALAHATANG PAGTINGIN",
    "total": "Kabuuan",
    "sessions": "session",
    "answered": "Nasagutan",
    "questions": " tanong",
    "correct": "Tama",
    "incorrect": "Mali",
    "accuracy": "Katumpakan",
    "studyTime": "Oras ng Pag-aaral",
    "history": "KASAYSAYAN",
    "historyTitle": "Kasaysayan ng Pag-aaral",
    "records": "rekord",
    "emptyTitle": "Dito nagsisimula ang paglalakbay mo.",
    "emptyDescription": "Wala pang rekord ng pag-aaral.\nLalabas dito ang mga rekord mo kapag nagsimula ka nang mag-aral.",
    "noDeckName": "Deck na Walang Pamagat",
    "delete": "Burahin",
    "deleteConfirm": "Sigurado ka bang gusto mong burahin ang rekord ng pag-aaral na ito?",
    "deleteError": "Nabigong burahin ang rekord ng pag-aaral.",
    "minutes": "min",
    "seconds": "seg",
    "time": "Oras",
    "calendar": "KALENDARYO",
    "calendarTitle": "Kalendaryo ng Pag-aaral",
    "prevMonth": "Nakaraang buwan",
    "nextMonth": "Susunod na buwan",
    "today": "Buwang ito",
    "studiedDays": "araw ng pag-aaral",
    "clearFilter": "Ipakita lahat"
  },
  "yo": {
    "eyebrow": "ÌTẸ̀SÍWÁJÚ RẸ",
    "title": "Àwọn Ìkọsílẹ̀ Ẹ̀kọ́",
    "subtitle": "Wo gbogbo ohun tí o ti kọ́ padà.",
    "loading": "Ó ń gbé àwọn ìkọsílẹ̀ ẹ̀kọ́ wọlé...",
    "loadError": "Kò lè gbé àwọn ìkọsílẹ̀ ẹ̀kọ́ wọlé.",
    "overview": "ÀKÓPỌ̀",
    "total": "Àpapọ̀",
    "sessions": "ìkẹ́kọ̀ọ́",
    "answered": "Tí a dáhùn",
    "questions": " ìbéèrè",
    "correct": "Ó tọ́",
    "incorrect": "Kò tọ́",
    "accuracy": "Ìṣe déédé",
    "studyTime": "Àkókò Ẹ̀kọ́",
    "history": "ÌTÀN",
    "historyTitle": "Ìtàn Ẹ̀kọ́",
    "records": "ìkọsílẹ̀",
    "emptyTitle": "Ìrìn-àjò rẹ bẹ̀rẹ̀ níbí.",
    "emptyDescription": "Kò sí ìkọsílẹ̀ ẹ̀kọ́ síbẹ̀.\nÀwọn ìkọsílẹ̀ rẹ yóò farahàn níbí nígbà tí o bá bẹ̀rẹ̀ ẹ̀kọ́.",
    "noDeckName": "Ìdìpọ̀ Láìní Àkọlé",
    "delete": "Pa rẹ́",
    "deleteConfirm": "Ṣé o dájú pé o fẹ́ pa ìkọsílẹ̀ ẹ̀kọ́ yìí rẹ́?",
    "deleteError": "Kò lè pa ìkọsílẹ̀ ẹ̀kọ́ náà rẹ́.",
    "minutes": "ìṣẹ́jú",
    "seconds": "ìṣẹ́jú-àáyá",
    "time": "Àkókò",
    "calendar": "KÀLẸ́ŃDÀ",
    "calendarTitle": "Kàlẹ́ńdà Ẹ̀kọ́",
    "prevMonth": "Oṣù tó kọjá",
    "nextMonth": "Oṣù tó ń bọ̀",
    "today": "Oṣù yìí",
    "studiedDays": "ọjọ́ ẹ̀kọ́",
    "clearFilter": "Fi gbogbo hàn"
  },
  "ha": {
    "eyebrow": "CI GABAN KA",
    "title": "Tarihin Karatu",
    "subtitle": "Duba duk abin da ka koya.",
    "loading": "Ana loda tarihin karatu...",
    "loadError": "An kasa loda tarihin karatu.",
    "overview": "BAYANIN GAMA GARI",
    "total": "Jimla",
    "sessions": "zama",
    "answered": "An amsa",
    "questions": " tambayoyi",
    "correct": "Daidai",
    "incorrect": "Ba daidai ba",
    "accuracy": "Daidaito",
    "studyTime": "Lokacin Karatu",
    "history": "TARIHI",
    "historyTitle": "Tarihin Karatu",
    "records": "tarihin",
    "emptyTitle": "Tafiyar ka tana farawa a nan.",
    "emptyDescription": "Babu tarihin karatu tukuna.\nTarihin ka zai bayyana a nan da zarar ka fara karatu.",
    "noDeckName": "Kundi Marar Take",
    "delete": "Share",
    "deleteConfirm": "Ka tabbata kana so ka share wannan tarihin karatu?",
    "deleteError": "An kasa share tarihin karatu.",
    "minutes": "minti",
    "seconds": "dakika",
    "time": "Lokaci",
    "calendar": "KALANDA",
    "calendarTitle": "Kalandar Karatu",
    "prevMonth": "Watan da ya gabata",
    "nextMonth": "Wata mai zuwa",
    "today": "Wannan wata",
    "studiedDays": "kwanakin karatu",
    "clearFilter": "Nuna duka"
  },
  "sw": {
    "eyebrow": "MAENDELEO YAKO",
    "title": "Rekodi za Kujifunza",
    "subtitle": "Tazama tena kila kitu ulichojifunza.",
    "loading": "Inapakia rekodi za kujifunza...",
    "loadError": "Imeshindwa kupakia rekodi za kujifunza.",
    "overview": "MUHTASARI",
    "total": "Jumla",
    "sessions": "vipindi",
    "answered": "Yaliyojibiwa",
    "questions": " maswali",
    "correct": "Sahihi",
    "incorrect": "Si sahihi",
    "accuracy": "Usahihi",
    "studyTime": "Muda wa Kusoma",
    "history": "HISTORIA",
    "historyTitle": "Historia ya Kujifunza",
    "records": "rekodi",
    "emptyTitle": "Safari yako inaanzia hapa.",
    "emptyDescription": "Hakuna rekodi za kujifunza bado.\nRekodi zako zitaonekana hapa mara tu unapoanza kusoma.",
    "noDeckName": "Seti Isiyo na Kichwa",
    "delete": "Futa",
    "deleteConfirm": "Je, una uhakika unataka kufuta rekodi hii ya kujifunza?",
    "deleteError": "Imeshindwa kufuta rekodi ya kujifunza.",
    "minutes": "dakika",
    "seconds": "sekunde",
    "time": "Muda",
    "calendar": "KALENDA",
    "calendarTitle": "Kalenda ya Kujifunza",
    "prevMonth": "Mwezi uliopita",
    "nextMonth": "Mwezi ujao",
    "today": "Mwezi huu",
    "studiedDays": "siku za kusoma",
    "clearFilter": "Onyesha yote"
  },
};

const localeMap: Record<AppLanguage, string> = {
  ja: "ja-JP",
  de: "de-DE",
  en: "en-GB",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
  es: "es-ES",
  ko: "ko-KR",
  fr: "fr-FR",
  it: "it-IT",
  pt: "pt-PT",
  id: "id-ID",
  ig: "ig-NG",
  "sv": "sv-SE",
  "nb": "nb-NO",
  "da": "da-DK",
  "fi": "fi-FI",
  "nl": "nl-NL",
  "pl": "pl-PL",
  "cs": "cs-CZ",
  "ro": "ro-RO",
  "hu": "hu-HU",
  "hr": "hr-HR",
  "sr": "sr-Latn-RS",
  "bg": "bg-BG",
  "sk": "sk-SK",
  "lt": "lt-LT",
  "lv": "lv-LV",
  "et": "et-EE",
  "is": "is-IS",
  "ca": "ca-ES",
  "el": "el-GR",
  "tr": "tr-TR",
  "ru": "ru-RU",
  "uk": "uk-UA",
  "ar": "ar-SA",
  "hi": "hi-IN",
  "bn": "bn-BD",
  "ur": "ur-PK",
  "fa": "fa-IR",
  "he": "he-IL",
  "th": "th-TH",
  "vi": "vi-VN",
  "ms": "ms-MY",
  "fil": "fil-PH",
  "yo": "yo-NG",
  "ha": "ha-NG",
  "sw": "sw-KE",
};

export default function StudyDataPage() {
  const { language } = useAppLanguage();

  const currentLanguage = (
    language in translations ? language : "en"
  ) as AppLanguage;

  const text = translations[currentLanguage];
  const locale = localeMap[currentLanguage];

  const [studyRecords, setStudyRecords] = useState<StudyRecord[]>([]);
  const [deckLanguages, setDeckLanguages] = useState<Record<string, string>>({});
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function formatDuration(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    if (minutes === 0) {
      return `${remaining}${text.seconds}`;
    }

    if (remaining === 0) {
      return `${minutes}${text.minutes}`;
    }

    return `${minutes}${text.minutes} ${remaining}${text.seconds}`;
  }

  function formatNumber(value: number) {
    return value.toLocaleString(locale);
  }

  function formatDate(dateString: string) {
    if (!dateString) return "";

    const date = new Date(`${dateString}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  }

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => onAuthStateChanged(auth, (user) => { setAuthUser(user); setAuthReady(true); }), []);

  useEffect(() => {
    if (!authReady) return;
    if (!authUser) { setStudyRecords([]); setDeckLanguages({}); setLoading(false); return; }
    const uid = authUser.uid;
    async function loadRecords() {
      try {
        const [snapshot, deckSnapshot] = await Promise.all([
          getDocs(collection(db, "users", uid, "studyRecords")),
          getDocs(collection(db, "users", uid, "decks")),
        ]);
        const languages: Record<string, string> = {};
        for (const item of deckSnapshot.docs) {
          const data = item.data();
          languages[data.name || item.id] = data.language || "";
        }
        setDeckLanguages(languages);

        const records: StudyRecord[] = snapshot.docs.map((item) => {
          const data = item.data();

          return {
            id: item.id,
            date: data.date || "",
            time: data.time || "",
            startedAt: Number(data.startedAt || 0),
            deckName: data.deckName || "",
            answered: Number(data.answered || 0),
            correct: Number(data.correct || 0),
            incorrect: Number(data.incorrect || 0),
            duration: Number(data.duration || 0),
          };
        });

        records.sort((a, b) => {
          if (a.startedAt && b.startedAt) {
            return b.startedAt - a.startedAt;
          }

          return b.date.localeCompare(a.date);
        });

        setStudyRecords(records);
      } catch (err) {
        console.error("Study record loading error:", err);
        setError("loadError");
      } finally {
        setLoading(false);
      }
    }

    loadRecords();
  }, [authReady, authUser]);

  const deleteStudyRecord = async (recordId: string) => {
    if (!window.confirm(text.deleteConfirm)) {
      return;
    }

    const uid = auth.currentUser?.uid;
    if (!uid) return;
    try {
      await deleteDoc(doc(db, "users", uid, "studyRecords", recordId));

      setStudyRecords((records) =>
        records.filter((record) => record.id !== recordId)
      );
    } catch (err) {
      console.error("Study record deletion error:", err);
      window.alert(text.deleteError);
    }
  };

  const totalAnswered = studyRecords.reduce(
    (sum, record) => sum + record.answered,
    0
  );

  const totalCorrect = studyRecords.reduce(
    (sum, record) => sum + record.correct,
    0
  );

  const totalIncorrect = studyRecords.reduce(
    (sum, record) => sum + record.incorrect,
    0
  );

  const totalDuration = studyRecords.reduce(
    (sum, record) => sum + record.duration,
    0
  );

  const byDate = new Map<string, { answered: number; correct: number; incorrect: number; duration: number; sessions: number }>();
  for (const record of studyRecords) {
    if (!record.date) continue;
    const entry = byDate.get(record.date) ?? { answered: 0, correct: 0, incorrect: 0, duration: 0, sessions: 0 };
    entry.answered += record.answered;
    entry.correct += record.correct;
    entry.incorrect += record.incorrect;
    entry.duration += record.duration;
    entry.sessions += 1;
    byDate.set(record.date, entry);
  }
  const calYear = calendarMonth.getFullYear();
  const calMonth = calendarMonth.getMonth();
  const firstWeekday = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-`;
  const studiedDaysInMonth = [...byDate.keys()].filter((d) => d.startsWith(monthPrefix)).length;
  const todayKey = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; })();
  const weekdayLabels = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(new Date(2026, 11, 27 + i))
  );
  const visibleRecords = selectedDate
    ? studyRecords.filter((record) => record.date === selectedDate)
    : studyRecords;
  const selectedDay = selectedDate ? byDate.get(selectedDate) : undefined;
  const selectedDayDecks = (() => {
    if (!selectedDate) return [];
    const map = new Map<string, { deckName: string; language: string; answered: number; correct: number; incorrect: number; duration: number; sessions: number }>();
    for (const record of visibleRecords) {
      const name = record.deckName || text.noDeckName;
      const entry = map.get(name) ?? {
        deckName: name,
        language: deckLanguages[record.deckName] || "",
        answered: 0, correct: 0, incorrect: 0, duration: 0, sessions: 0,
      };
      entry.answered += record.answered;
      entry.correct += record.correct;
      entry.incorrect += record.incorrect;
      entry.duration += record.duration;
      entry.sessions += 1;
      map.set(name, entry);
    }
    return [...map.values()].sort((a, b) => b.answered - a.answered);
  })();
  const languageName = (code: string) => {
    if (!code) return "";
    try {
      return new Intl.DisplayNames([locale], { type: "language" }).of(code.split("-")[0]) ?? code;
    } catch { return code; }
  };

  const overallRate =
    totalAnswered > 0
      ? Math.round((totalCorrect / totalAnswered) * 100)
      : 0;

  return (
    <main className="study-data-page">
      <header className="study-data-header">
        <p className="study-data-eyebrow">{text.eyebrow}</p>

        <h1>{text.title}</h1>

        <p className="study-data-subtitle">{text.subtitle}</p>
      </header>

      {loading ? (
        <p className="study-data-message">{text.loading}</p>
      ) : error ? (
        <p className="study-data-message">{text[error]}</p>
      ) : (
        <>
          <section className="study-data-summary">
            <div className="study-data-section-heading">
              <div>
                <p className="study-data-eyebrow">{text.overview}</p>
                <h2>{text.total}</h2>
              </div>

              <span className="study-data-session-count">
                {formatNumber(studyRecords.length)} {text.sessions}
              </span>
            </div>

            <div className="study-data-stats">
              <div className="study-data-stat study-data-stat-wide">
                <span>{text.answered}</span>
                <strong>{formatNumber(totalAnswered)}</strong>
                <small>{text.questions}</small>
              </div>

              <div className="study-data-stat">
                <span>{text.correct}</span>
                <strong>{formatNumber(totalCorrect)}</strong>
                <small>{text.questions}</small>
              </div>

              <div className="study-data-stat">
                <span>{text.incorrect}</span>
                <strong>{formatNumber(totalIncorrect)}</strong>
                <small>{text.questions}</small>
              </div>

              <div className="study-data-stat study-data-rate">
                <span>{text.accuracy}</span>
                <strong>{overallRate}</strong>
                <small>%</small>
              </div>

              <div className="study-data-stat">
                <span>{text.studyTime}</span>
                <strong>{formatDuration(totalDuration)}</strong>
              </div>
            </div>
          </section>

          <section className="study-data-calendar">
            <div className="study-data-section-heading">
              <div>
                <p className="study-data-eyebrow">{text.calendar}</p>
                <h2>{text.calendarTitle}</h2>
              </div>
              <span className="study-data-session-count">
                {formatNumber(studiedDaysInMonth)} {text.studiedDays}
              </span>
            </div>
            <div className="study-data-cal-nav">
              <button type="button" aria-label={text.prevMonth} onClick={() => setCalendarMonth(new Date(calYear, calMonth - 1, 1))}>‹</button>
              <strong>{new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" }).format(calendarMonth)}</strong>
              <button type="button" aria-label={text.nextMonth} onClick={() => setCalendarMonth(new Date(calYear, calMonth + 1, 1))}>›</button>
              <button type="button" className="study-data-cal-today" onClick={() => { const n = new Date(); setCalendarMonth(new Date(n.getFullYear(), n.getMonth(), 1)); }}>{text.today}</button>
            </div>
            <div className="study-data-cal-grid">
              {weekdayLabels.map((label, i) => (
                <span key={i} className="study-data-cal-weekday">{label}</span>
              ))}
              {Array.from({ length: firstWeekday }, (_, i) => (
                <span key={`blank-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const key = `${monthPrefix}${String(day).padStart(2, "0")}`;
                const entry = byDate.get(key);
                const level = !entry ? 0 : entry.answered >= 100 ? 3 : entry.answered >= 30 ? 2 : 1;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`${formatDate(key)}${entry ? ` ${entry.answered}${text.questions} ${formatDuration(entry.duration)}` : ""}`}
                    aria-pressed={selectedDate === key}
                    className={`study-data-cal-day level-${level}${key === todayKey ? " is-today" : ""}${selectedDate === key ? " is-selected" : ""}`}
                    onClick={() => setSelectedDate(selectedDate === key ? null : key)}
                  >
                    <span>{day}</span>
                    {entry ? <small>{formatNumber(entry.answered)}</small> : null}
                  </button>
                );
              })}
            </div>
            {selectedDate ? (
              <button type="button" className="study-data-cal-clear" onClick={() => setSelectedDate(null)}>
                {formatDate(selectedDate)} · {text.clearFilter}
              </button>
            ) : null}
            {selectedDate && selectedDay ? (
              <div className="study-data-day-detail">
                <div className="study-data-day-stats">
                  <span>{text.answered} <strong>{formatNumber(selectedDay.answered)}{text.questions}</strong></span>
                  <span>{text.correct} <strong>{formatNumber(selectedDay.correct)}{text.questions}</strong></span>
                  <span>{text.incorrect} <strong>{formatNumber(selectedDay.incorrect)}{text.questions}</strong></span>
                  <span>{text.accuracy} <strong>{selectedDay.answered > 0 ? Math.round((selectedDay.correct / selectedDay.answered) * 100) : 0}%</strong></span>
                  <span>{text.studyTime} <strong>{formatDuration(selectedDay.duration)}</strong></span>
                  <span><strong>{formatNumber(selectedDay.sessions)}</strong> {text.sessions}</span>
                </div>
                <div className="study-data-day-decks">
                  {selectedDayDecks.map((deck) => (
                    <div key={deck.deckName} className="study-data-day-deck">
                      <span className="study-data-day-deck-name">
                        {deck.deckName}
                        {deck.language ? <small>{languageName(deck.language)}</small> : null}
                      </span>
                      <span>
                        {formatNumber(deck.answered)}{text.questions} · {text.accuracy} {deck.answered > 0 ? Math.round((deck.correct / deck.answered) * 100) : 0}% · {formatDuration(deck.duration)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <section className="study-data-history">
            <div className="study-data-section-heading">
              <div>
                <p className="study-data-eyebrow">{text.history}</p>
                <h2>{text.historyTitle}</h2>
              </div>

              <span className="study-data-session-count">
                {formatNumber(visibleRecords.length)} {text.records}
              </span>
            </div>

            {visibleRecords.length === 0 ? (
              <div className="study-data-empty">
                <h3>{text.emptyTitle}</h3>
                <p>{text.emptyDescription}</p>
              </div>
            ) : (
              <div className="study-data-record-list">
                {visibleRecords.map((record) => {
                  const rate =
                    record.answered > 0
                      ? Math.round(
                          (record.correct / record.answered) * 100
                        )
                      : 0;

                  return (
                    <article
                      key={record.id}
                      className="study-data-record"
                    >
                      <div className="study-data-record-top">
                        <div>
                          <p className="study-data-record-date">
                            {formatDate(record.date)}
                            {record.time ? ` · ${record.time}` : ""}
                          </p>

                          <h3>
                            {record.deckName || text.noDeckName}
                          </h3>
                        </div>

                        <button
                          type="button"
                          className="study-data-delete"
                          onClick={() => deleteStudyRecord(record.id)}
                        >
                          {text.delete}
                        </button>
                      </div>

                      <div className="study-data-record-stats">
                        <span>
                          {text.answered} {formatNumber(record.answered)}
                          {text.questions}
                        </span>

                        <span className="study-data-record-rate">
                          {text.accuracy} {rate}%
                        </span>

                        <span>
                          {text.correct} {formatNumber(record.correct)}
                          {text.questions}
                        </span>

                        <span>
                          {text.incorrect} {formatNumber(record.incorrect)}
                          {text.questions}
                        </span>

                        <span>
                          {text.time} {formatDuration(record.duration)}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <style jsx>{`
        .study-data-page {
          min-height: 100vh;
          padding: 48px 24px 80px;
          background: #f7f8f6;
          color: #292f2b;
        }

        .study-data-header,
        .study-data-summary,
        .study-data-history {
          width: 100%;
          max-width: 820px;
          margin-right: auto;
          margin-left: auto;
        }

        .study-data-header {
          margin-bottom: 36px;
        }

        .study-data-eyebrow {
          margin: 0 0 8px;
          color: var(--anki-theme-dark);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.16em;
        }

        .study-data-header h1 {
          margin: 0;
          font-size: clamp(30px, 5vw, 42px);
          font-weight: 600;
          letter-spacing: -0.045em;
        }

        .study-data-subtitle {
          margin-top: 12px;
          color: #818981;
          font-size: 14px;
        }

        .study-data-summary,
        .study-data-history {
          margin-bottom: 36px;
        }

        .study-data-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
        }

        .study-data-section-heading h2 {
          margin: 0;
          font-size: 21px;
          font-weight: 600;
          letter-spacing: -0.03em;
        }

        .study-data-session-count {
          color: #8b938c;
          font-size: 12px;
          white-space: nowrap;
        }

        .study-data-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1px;
          overflow: hidden;
          border: 1px solid #e6e9e4;
          border-radius: 18px;
          background: #e6e9e4;
        }

        .study-data-stat {
          display: flex;
          min-height: 112px;
          flex-wrap: wrap;
          align-content: center;
          align-items: baseline;
          gap: 5px 8px;
          padding: 20px;
          background: #fff;
        }

        .study-data-stat-wide {
          grid-column: 1 / -1;
          min-height: 132px;
          background: var(--anki-theme-light);
        }

        .study-data-stat span {
          width: 100%;
          color: #7b857c;
          font-size: 12px;
        }

        .study-data-stat strong {
          font-size: 29px;
          font-weight: 600;
          letter-spacing: -0.04em;
        }

        .study-data-stat-wide strong,
        .study-data-rate strong {
          color: var(--anki-theme-dark);
        }

        .study-data-stat small {
          color: #879087;
          font-size: 12px;
        }

        .study-data-empty {
          padding: 42px 24px;
          border: 1px dashed #d8ded7;
          border-radius: 18px;
          text-align: center;
          background: #fff;
        }

        .study-data-empty h3 {
          margin: 0 0 8px;
          font-size: 16px;
          font-weight: 600;
        }

        .study-data-empty p,
        .study-data-message {
          color: #818981;
          font-size: 13px;
          line-height: 1.9;
          white-space: pre-line;
        }

        .study-data-record-list {
          display: grid;
          gap: 12px;
        }

        .study-data-record {
          padding: 22px;
          border: 1px solid #e6e9e4;
          border-radius: 16px;
          background: #fff;
          transition: border-color 160ms ease;
        }

        .study-data-record:hover {
          border-color: var(--anki-theme-color);
        }

        .study-data-record-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
        }

        .study-data-record-date {
          margin: 0 0 8px;
          color: #8b938c;
          font-size: 11px;
        }

        .study-data-record h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
        }

        .study-data-delete {
          padding: 5px 0 5px 10px;
          border: 0;
          background: transparent;
          color: #a07878;
          font-size: 12px;
          cursor: pointer;
        }

        .study-data-delete:hover {
          color: #b44848;
        }

        .study-data-record-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 10px 18px;
          color: #69736b;
          font-size: 12px;
        }

        .study-data-record-rate {
          color: var(--anki-theme-dark);
          font-weight: 600;
        }


        .study-data-calendar {
          width: 100%;
          max-width: 820px;
          margin: 0 auto 36px;
        }
        .study-data-cal-nav {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
        }
        .study-data-cal-nav button {
          min-width: 40px;
          min-height: 40px;
          border: 1px solid #e6e9e4;
          border-radius: 999px;
          background: #fff;
          font-size: 18px;
          cursor: pointer;
        }
        .study-data-cal-nav strong { font-size: 16px; }
        .study-data-cal-nav .study-data-cal-today {
          margin-left: auto;
          padding: 0 14px;
          font-size: 12px;
        }
        .study-data-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 6px;
          padding: 14px;
          border: 1px solid #e6e9e4;
          border-radius: 18px;
          background: #fff;
        }
        .study-data-cal-weekday {
          text-align: center;
          color: #8b938c;
          font-size: 11px;
          padding-bottom: 2px;
        }
        .study-data-cal-day {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1px;
          min-height: 48px;
          border: 1px solid transparent;
          border-radius: 12px;
          background: #f7f8f6;
          color: #69736b;
          font-size: 13px;
          cursor: pointer;
        }
        .study-data-cal-day small { font-size: 10px; font-weight: 700; }
        .study-data-cal-day.level-1 { background: var(--anki-theme-light); color: #292f2b; }
        .study-data-cal-day.level-2 { background: var(--anki-theme-color); color: #fff; }
        .study-data-cal-day.level-3 { background: var(--anki-theme-dark); color: #fff; }
        .study-data-cal-day.is-today { border-color: var(--anki-theme-dark); }
        .study-data-cal-day.is-selected { outline: 2px solid var(--anki-theme-dark); outline-offset: 1px; }
        .study-data-day-detail {
          margin-top: 12px;
          padding: 16px;
          border: 1px solid #e6e9e4;
          border-radius: 18px;
          background: #fff;
        }
        .study-data-day-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 20px;
          color: #69736b;
          font-size: 13px;
          padding-bottom: 12px;
          border-bottom: 1px solid #eef1ec;
        }
        .study-data-day-stats strong { color: #292f2b; }
        .study-data-day-decks { display: grid; gap: 10px; padding-top: 12px; }
        .study-data-day-deck {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 4px 16px;
          color: #69736b;
          font-size: 12px;
        }
        .study-data-day-deck-name { color: #292f2b; font-size: 14px; font-weight: 600; }
        .study-data-day-deck-name small {
          margin-left: 8px;
          padding: 2px 8px;
          border-radius: 999px;
          background: var(--anki-theme-light);
          color: var(--anki-theme-dark);
          font-size: 11px;
          font-weight: 600;
        }
        .study-data-cal-clear {
          margin-top: 10px;
          padding: 8px 14px;
          border: 1px solid #e6e9e4;
          border-radius: 999px;
          background: #fff;
          font-size: 12px;
          cursor: pointer;
        }
        @media (min-width: 600px) {
          .study-data-stats {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }

          .study-data-stat-wide {
            grid-column: span 2;
          }
        }

        @media (max-width: 480px) {
          .study-data-page {
            padding: 30px 16px 56px;
          }
        }
      `}</style>
    </main>
  );
}
