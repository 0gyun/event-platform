import type { Event } from "@/types/event";
// 고정 데모 기준일: 현재 날짜나 서버 시간대에 의존하지 않습니다.
export const demoDate = "2026-11-12";
export const weekendStart = "2026-11-14";
export const weekendEnd = "2026-11-15";
export const events: Event[] = [
    {
        "id": "midnight-wave",
        "title": "미드나잇 웨이브 : 가을의 잔상",
        "artist": "미드나잇 웨이브 · 소음의 숲",
        "category": "밴드",
        "city": "서울",
        "venue": "홍대 프리즘홀",
        "startsAt": "2026-11-14T19:00:00+09:00",
        "price": 35000,
        "poster": "/posters/wave.svg",
        "popular": true,
        "blurb": "차가워진 공기를 가르는 뜨거운 기타 사운드. 두 밴드가 들려주는 가을의 마지막 파동을 가까운 무대에서 만나보세요."
    },
    {
        "id": "blue-room",
        "title": "블루룸 재즈 클럽",
        "artist": "김하늘 트리오",
        "category": "재즈",
        "city": "서울",
        "venue": "성수 블루룸",
        "startsAt": "2026-11-15T18:30:00+09:00",
        "price": 28000,
        "poster": "/posters/blue.svg",
        "popular": true,
        "blurb": "피아노, 베이스, 드럼이 나누는 다정한 대화. 스탠더드 재즈와 트리오의 자작곡이 흐르는 편안한 저녁입니다."
    },
    {
        "id": "small-season",
        "title": "우리의 작은 계절",
        "artist": "윤슬 · 오후의 산책",
        "category": "인디",
        "city": "부산",
        "venue": "전포 어쿠스틱 라운지",
        "startsAt": "2026-11-14T17:00:00+09:00",
        "price": 22000,
        "poster": "/posters/season.svg",
        "popular": true,
        "blurb": "담백한 목소리와 어쿠스틱 기타로 기록한 일상의 장면들. 잠시 쉬어가는 마음으로 함께해 주세요."
    },
    {
        "id": "after-curtain",
        "title": "커튼이 내려간 뒤",
        "artist": "극단 모퉁이",
        "category": "연극",
        "city": "서울",
        "venue": "대학로 작은극장",
        "startsAt": "2026-11-20T19:30:00+09:00",
        "price": 30000,
        "poster": "/posters/curtain.svg",
        "popular": true,
        "blurb": "공연이 끝난 텅 빈 극장에서 시작되는 세 사람의 이야기. 웃음과 침묵 사이, 우리가 미처 전하지 못한 말들을 만납니다."
    },
    {
        "id": "strings",
        "title": "일요일의 현악 사중주",
        "artist": "온유 콰르텟",
        "category": "클래식",
        "city": "대구",
        "venue": "수성 살롱",
        "startsAt": "2026-11-15T15:00:00+09:00",
        "price": 20000,
        "poster": "/posters/strings.svg",
        "popular": false,
        "blurb": "모차르트부터 영화 음악까지, 해설과 함께 듣는 현악 사중주. 클래식이 처음인 분도 편안하게 즐길 수 있습니다."
    },
    {
        "id": "laugh",
        "title": "오늘도 웃고 갑니다",
        "artist": "스탠드업 크루 오프",
        "category": "코미디",
        "city": "부산",
        "venue": "광안 코미디 스테이지",
        "startsAt": "2026-11-15T20:00:00+09:00",
        "price": 18000,
        "poster": "/posters/laugh.svg",
        "popular": false,
        "blurb": "평범한 하루를 조금 다르게 보는 네 명의 코미디언. 일상의 작은 발견으로 채우는 코미디 나이트입니다."
    },
    {
        "id": "night-drive",
        "title": "나이트 드라이브 라이브",
        "artist": "네온 시티",
        "category": "밴드",
        "city": "인천",
        "venue": "부평 사운드팩토리",
        "startsAt": "2026-11-21T19:00:00+09:00",
        "price": 32000,
        "poster": "/posters/wave.svg",
        "popular": false,
        "blurb": "도시의 밤을 닮은 신스와 기타. 네온 시티의 새로운 곡을 가장 먼저 들어보는 작은 라이브입니다."
    },
    {
        "id": "postcard",
        "title": "너에게 보내는 엽서",
        "artist": "서우",
        "category": "인디",
        "city": "대구",
        "venue": "동성로 음악창고",
        "startsAt": "2026-11-22T17:00:00+09:00",
        "price": 25000,
        "poster": "/posters/season.svg",
        "popular": false,
        "blurb": "여행지에서 써 내려간 노래와 이야기. 싱어송라이터 서우의 첫 번째 소극장 단독 공연입니다."
    },
    {
        "id": "jazz-letter",
        "title": "재즈로 쓰는 편지",
        "artist": "이도현 퀄텟",
        "category": "재즈",
        "city": "부산",
        "venue": "해운대 노트",
        "startsAt": "2026-11-21T19:30:00+09:00",
        "price": 26000,
        "poster": "/posters/blue.svg",
        "popular": false,
        "blurb": "색소폰의 따스한 음색으로 전하는 늦가을의 안부. 네 연주자가 함께 만드는 즉흥의 순간을 만나세요."
    },
    {
        "id": "piano",
        "title": "피아노 옆 작은 의자",
        "artist": "정다은",
        "category": "클래식",
        "city": "서울",
        "venue": "연희 음악살롱",
        "startsAt": "2026-11-14T14:00:00+09:00",
        "price": 15000,
        "poster": "/posters/strings.svg",
        "popular": false,
        "blurb": "드뷔시와 쇼팽의 소품을 가까이에서 듣는 오후. 연주자의 짧은 해설이 음악으로 들어가는 문을 열어줍니다."
    },
    {
        "id": "neighbors",
        "title": "옆집 사람들",
        "artist": "극단 사이",
        "category": "연극",
        "city": "인천",
        "venue": "개항장 소극장",
        "startsAt": "2026-11-14T16:00:00+09:00",
        "price": 20000,
        "poster": "/posters/curtain.svg",
        "popular": false,
        "blurb": "같은 건물에 살지만 서로를 모르는 이웃들. 어느 날 도착한 잘못된 편지 한 통이 작은 소동을 일으킵니다."
    },
    {
        "id": "open-mic",
        "title": "토요일 오픈 마이크",
        "artist": "로컬 코미디언 5인",
        "category": "코미디",
        "city": "서울",
        "venue": "합정 스몰스테이지",
        "startsAt": "2026-11-14T20:00:00+09:00",
        "price": 0,
        "poster": "/posters/laugh.svg",
        "popular": false,
        "blurb": "새로운 농담이 처음 무대에 오르는 날. 다섯 코미디언의 실험과 도전을 함께 즐기는 무료 공연입니다."
    }
];
export const cities = [...new Set(events.map((event) => event.city))];
export function getEventById(id: string) { return events.find((event) => event.id === id); }
export function isWeekend(event: Event) { const date = event.startsAt.slice(0, 10); return date >= weekendStart && date <= weekendEnd; }
export function formatDate(value: string) { return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value)); }
export function formatPrice(price: number) { return price === 0 ? "무료" : `${price.toLocaleString("ko-KR")}원`; }
