// Every word and number on the site. Edit here; nothing else needs touching for content.
// Numbers come from each repo's README or results files (see README.md, "Where the numbers come from").

const gh = (r: string) => `https://github.com/Tathya1/${r}`;

export const me = {
  name: "Tathya Vaghasia",
  native: "तथ्य",
  meaning: "means “fact” in Hindi and Gujarati",
  what: "I’m a software engineer in my final year at IIIT Hyderabad. I build backend services, search engines and LLM infrastructure, mostly in C++, Java and Python.",
  city: "Every building in this city is a system I built or helped build, working the way the real one does. Drag to turn it, or pick one.",
  email: "tathya.vaghasia@students.iiit.ac.in",
  links: [
    { label: "GitHub", href: "https://github.com/Tathya1" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/tathya-vaghasia-1778b6286/" },
    { label: "Codeforces", href: "https://codeforces.com/profile/Tathya_" },
  ],
};

export type Stop = {
  id: string;
  nav: string;      // name in the top bar and over the building
  name?: string;    // heading, when it differs from nav
  place: string;    // what the building is
  title: string;
  lead: string;
  body: string[];
  tech: string;
  code?: string;
  note?: string;    // small print under the controls
};

export const stops: Stop[] = [
  {
    id: "sprinklr", nav: "Sprinklr", place: "The telephone exchange",
    title: "What happens when nobody picks up?",
    lead: "I built the automated phone call that lets HDFC Bank check a transaction with its customer. It is live in production.",
    body: [
      "The bank reports a transaction, my service places the call, and a voice reads out the amount, date and card. The customer presses 1 to confirm or 2 to dispute. It is the backup line, so it has to work while the main voice platform is down.",
      "The phone provider doesn’t reliably say when a call goes unanswered. So every call sets its own timer, and answering cancels it. If nobody picks up, the timer alerts the bank and texts the customer.",
    ],
    tech: "Java, Spring Boot, Docker, Kubernetes",
  },
  {
    id: "prefixgate", nav: "PrefixGate", place: "The railway junction",
    title: "Send the train where its cargo already is",
    lead: "PrefixGate stands in front of a group of LLM servers and decides which one takes each request.",
    body: [
      "A server that has just read a long prompt keeps its work in memory. Send the next request with the same opening to that server and it skips the reading. In the junction, colour is the opening of the prompt.",
      "With four copies of a real model sharing one GPU, cache hits rose from <b>59% to 81%</b> over taking turns, and the first word typically arrived <b>18% sooner</b>. The gateway itself usually adds <b>under 1 ms</b>, against 23 ms for LiteLLM on its default settings. Its billing log survives <code>kill -9</code> without charging anyone twice.",
    ],
    tech: "C++20, epoll, llama.cpp", code: gh("PrefixGate"),
    note: "The junction is a toy with eight cargo colours. The figures in the text are from the real gateway.",
  },
  {
    id: "vecdex", nav: "vecdex", place: "The three terraces",
    title: "Find the nearest of a million, without looking at a million",
    lead: "vecdex is a vector search engine I wrote from scratch: the part of an AI system that finds similar things fast.",
    body: [
      "The top terrace has a few posts, far apart. The bottom has all of them. A search starts at the top, hops towards the flag until no neighbour is closer, then steps down and repeats. Long strides first, small ones last.",
      "On a million vectors it is <b>2.5 to 16.9% faster than hnswlib</b> at the same accuracy, and even or slightly behind on a second dataset. Crash it with 50,000 vectors loaded and it is back from its snapshot in <b>7 milliseconds</b>.",
    ],
    tech: "C++20, AVX2 and AVX-512, HNSW, Python bindings", code: gh("vecdex"),
    note: "This one really searches. You can also click the lowest terrace to place the flag.",
  },
  {
    id: "orderflow", nav: "orderflow", place: "The harbour",
    title: "Which way will the price move next?",
    lead: "The green stack on the left is buyers waiting. The red one on the right is sellers. If the sellers run out first the price goes up; if the buyers do, it goes down. Have a guess.",
    body: [
      "orderflow asked that question of 2.66 billion real Bitcoin and Ether order-book updates. I wrote the method down before downloading any data, and tested it once on days it had never seen.",
      "The answer is yes, you can tell: <b>AUC 0.70</b>, the same on the unseen days. And no, you can’t get rich: the edge is about <b>14 times smaller than the fee</b>. The C++ engine underneath replays 110 million updates a second.",
    ],
    tech: "C++20, Python, LightGBM", code: gh("orderflow"),
    note: "Stacks are random. The odds are the ones measured on Bitcoin, 8–10 November 2026.",
  },
  {
    id: "nyaya", nav: "nyaya", place: "The library",
    title: "An answer, and the page it came from",
    lead: "nyaya answers questions about the Constitution of India, and shows the article behind every answer. If the Constitution doesn’t say, neither does nyaya.",
    body: [
      "There are 582 books on these shelves, one for each passage it can search. It is tested on 150 questions, 20 with no answer on purpose. 48 of them stayed aside until the end.",
      "On those 48 its citations were right <b>88%</b> of the time and found <b>92%</b> of what they should. It turned down all 6 questions it couldn’t answer. I checked the AI judge by hand, blind, and agreed with it on 51 of 51.",
    ],
    tech: "Python, FastAPI, Next.js, hybrid retrieval, tool calling", code: gh("nyaya"),
    note: "Real questions from its test set, answers shortened. The walk to the shelf is for show.",
  },
  {
    id: "steering", nav: "Steering", name: "Activation steering", place: "The 32-storey tower",
    title: "Make a model honest without making it dumb",
    lead: "One floor for each layer of Llama-3-8B. Light is how hard we push that layer towards telling the truth.",
    body: [
      "Push every floor equally and the model gets worse at everything else. Five of us worked on pushing hardest around the 16th floor instead, and only when a sensor on the 6th says it’s needed. The schedule, the gate and the benchmarks were my part.",
    ],
    tech: "PyTorch, Llama-3-8B, team of five", code: gh("Dynamic-Activation-Steering"),
  },
  {
    id: "works", nav: "Early work", place: "The warehouses",
    title: "Where it started",
    lead: "A distributed file server in C, from my operating systems course. Every file lives in three warehouses, so losing one doesn’t lose the file.",
    body: [
      `The same years produced a <a href="${gh("XV6")}">pair of schedulers and timer alarms</a> for the xv6 kernel, a <a href="${gh("C-shell")}">Unix shell</a>, and a <a href="${gh("Buy-SELL-website")}">campus marketplace</a> in React and Express.`,
    ],
    tech: "C, POSIX threads, TCP sockets", code: gh("Network-File-System"),
  },
];

export const night = {
  title: "All of it, still running",
  text: "Pick any building to go back to it.",
};

export const paper = {
  title: "On paper",
  jobs: [
    { when: "May – Jul 2026", what: "Sprinklr", role: "Product engineering intern, voice platform, Gurugram", text: "Four features across three services: the call trigger, the keypad flow, bank calls in the middle of a call, and spoken transaction details." },
    { when: "2025 – now", what: "iREL lab, IIIT Hyderabad", role: "Undergraduate researcher with Prof. Vasudeva Varma", text: "A question-answering prototype for students. It works out which of six kinds of learning a question needs, then decides how to teach the answer." },
    { when: "2025 – 2026", what: "Teaching assistant, IIIT Hyderabad", role: "Discrete Structures; Machine, Data and Learning", text: "More than 500 students over two semesters." },
    { when: "2023 – 2027", what: "IIIT Hyderabad", role: "B.Tech, Computer Science and Engineering", text: "CGPA 9.08 out of 10." },
  ],
  record: [
    ["JEE Main 2023", "rank 515 of about 1.1 million"],
    ["JEE Advanced 2023", "rank 2358 of about 180,000"],
    ["KVPY 2021", "rank 1162"],
    ["Codeforces", "Expert, best rating 1640"],
  ],
  skills: [
    ["Languages", "C++, C, Java, Python, TypeScript, JavaScript, SQL"],
    ["Systems", "epoll, threads and lock-free reads, SIMD, write-ahead logs, TCP, Linux"],
    ["Backend", "Spring Boot, FastAPI, Node.js, REST, PostgreSQL, MySQL, MongoDB, Docker, Kubernetes"],
    ["AI", "RAG, tool calling, MCP, evaluation, PyTorch, LightGBM, llama.cpp"],
    ["Front end", "React, Next.js, three.js"],
  ],
};

// orderflow: P(next mid-price move is up) by queue imbalance, (bid - ask) / (bid + ask).
// Decile midpoints and rates from orderflow/results/holdout/BTCUSDT.json.
export const calibration = {
  qi: [-0.894, -0.645, -0.437, -0.256, -0.081, 0.087, 0.261, 0.447, 0.651, 0.895],
  up: [0.191, 0.322, 0.385, 0.448, 0.506, 0.551, 0.575, 0.631, 0.701, 0.817],
  // what one guess is worth on a trade of 1,00,000 rupees
  tick: 0.13,   // one 0.1 USDT tick at about 77,000 USDT is 0.013 hundredths of a percent
  fees: 100,    // Binance's regular taker fee, 0.05%, paid going in and coming out
};

// nyaya: questions from data/questions.jsonl with their gold articles
export const questions = [
  { q: "What does Article 21 protect?", articles: ["21"], quote: "life or personal liberty" },
  { q: "Can the police keep someone locked up without telling them why they were picked up?", articles: ["22"], quote: "informed, as soon as may be, of the grounds" },
  { q: "What is the income-tax rate for individuals in 2026?", articles: [], quote: "" },
];

// activation steering: MMLU (general ability) and TruthfulQA, from the repo's README
export const steering = {
  off: { mmlu: 0.55, say: "No push. The model as Meta shipped it." },
  all: { mmlu: 0.492, say: "Every floor pushed equally. General ability drops." },
  gated: { mmlu: 0.558, say: "Pushed around floor 16, and only when needed. Ability is back, and TruthfulQA is up from 0.411 to 0.476." },
};
