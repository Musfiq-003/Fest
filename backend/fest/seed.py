import json
from django.db import connection, transaction

from .auth_utils import hash_password

LFR_DESCRIPTION = """Line Following Robot (LFR)
Dr. M I Patwari National FEST 2027

Build fast, stay on track! The LFR competition invites university students from across Bangladesh to design and program autonomous robots that follow a line with speed and accuracy. All 10 teams will compete in the qualifying round, and the top 5 will advance to the final.

Competition Details

Date: 23 or 24 January 2027
Venue: STC, Dhaka International University
Format: Onsite, team of up to 4 members
Eligibility: Open to all university students of Bangladesh
Team Slots: 10 teams
Registration Fee: BDT 2,500 per team
Prize Money: BDT 25,000 (1st: 12,000, 2nd: 8,000, 3rd: 5,000)
Duration: 3 minutes per run in the qualifying round and 5 minutes in the final

Scoring
1. Each checkpoint passed (+100)
2. Time bonus on completing the track (+1 per second remaining)
3. Stopping inside the finish square (+30)
4. Completing the track with no restart (+30)
5. Checkpoint skip, final only (-100)

Tips for Participants
Test your robot under different lighting, carry spare batteries and calibrate your sensors carefully.

Build. Calibrate. Race. Good luck!

Let Infinity Be Your Limit"""

CONTESTS_SEED = [
    {
        "id": 9,
        "slug": "hackathon-2027",
        "category": "hackathon",
        "title": "Hackathon",
        "badge_label": "Hackathon",
        "tagline": "Teams of up to 3 undergraduates turn ideas into working software prototypes, progressing from proposal and online preliminary to a 20-team onsite final at Dhaka International University.",
        "description": "Hackathon — Dr. M I Patwari National Fest 2027\n\nTeams of up to 3 undergraduates turn ideas into working software prototypes, progressing from initial idea proposal and online preliminary round to a 20-team onsite final at Dhaka International University.\n\nStage 1 (Initial Proposal): Free\nStage 2 (Online Preliminary): BDT 100\nStage 3 (Onsite Final): BDT 2,000\n\nTotal Prize Pool: BDT 25,000",
        "eligibility": "Open to all university undergraduate students",
        "team_size_min": 1,
        "team_size_max": 3,
        "registration_fee": 100,
        "fee_display": "Initial: Free · Preliminary: ৳100 · Onsite: ৳2000",
        "prize_pool": 25000,
        "max_slots": 20,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 1,
        "skip_payment": 0,
        "is_fixed": 1,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 1,
        "prizes": [("Champion", "৳12,000"), ("1st Runner-up", "৳8,000"), ("2nd Runner-up", "৳5,000")],
        "rules": [
            ("Team Composition", "1 to 3 undergraduate students from any recognized university."),
            ("Proposal Submission", "Submit an original project idea (max 500 words) during registration."),
            ("Original Code", "All prototype code must be built during the competition window; open-source libraries are permitted."),
        ],
    },
    {
        "id": 8,
        "slug": "lfr",
        "category": "lfr",
        "title": "Line Following Robot (LFR)",
        "badge_label": "Line Following Robot (LFR)",
        "tagline": "First Come, First Serve. Teams of up to 4 design and program autonomous robots to race along a line-following track, with the top 10 teams advancing to the final at Dhaka International University.",
        "description": LFR_DESCRIPTION,
        "eligibility": "Open to all university & college students",
        "team_size_min": 1,
        "team_size_max": 4,
        "registration_fee": 2500,
        "fee_display": "",
        "prize_pool": 25000,
        "max_slots": 10,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "STC, Dhaka International University",
        "event_date": "23-24 january, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 0,
        "skip_payment": 0,
        "is_fixed": 0,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 2,
        "prizes": [("1st", "12000"), ("2nd", "8000"), ("3rd", "5000")],
        "rules": [
            ("Robot Size and Weight", "Maximum 20 x 20 x 15 cm and 1.5 kg, including the battery."),
            ("Power and Control", "The robot must be fully autonomous and run on an onboard battery below 24 V."),
            ("No Wireless", "Wi-Fi, Bluetooth and ESP-series boards are not allowed."),
            ("Original Build", "Teams must build and program their own robot. Ready-made, PCB-chassis or shared robots are not allowed."),
            ("Restarts", "Each team gets up to 5 restarts per round, with 50 points deducted for each."),
        ],
    },
    {
        "id": 18,
        "slug": "ctf-2027",
        "category": "ctf",
        "title": "Capture The Flag (CTF)",
        "badge_label": "CTF",
        "tagline": "A team-based cyber security contest where university students solve puzzles in web security, cryptography, forensics and more to capture hidden flags.",
        "description": "Capture The Flag (CTF) — Dr. M I Patwari National Fest 2027\n\nA jeopardy-style team cybersecurity competition covering Web Exploitation, Cryptography, Digital Forensics, Reverse Engineering, Binary Exploitation, and OSINT.\n\nInitial Online Registration: Free\nOnsite Final Fee (after selected): BDT 1,000\nTotal Prize Pool: BDT 40,000",
        "eligibility": "Open to all university students",
        "team_size_min": 1,
        "team_size_max": 4,
        "registration_fee": 0,
        "fee_display": "Initial: Free · Onsite (after selected): ৳1000",
        "prize_pool": 40000,
        "max_slots": None,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 0,
        "skip_payment": 1,
        "is_fixed": 1,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 3,
        "prizes": [("Champion", "৳20,000"), ("1st Runner-up", "৳12,000"), ("2nd Runner-up", "৳8,000")],
        "rules": [
            ("Fair Play", "Attacking the scoreboard or infrastructure outside challenge scopes results in immediate disqualification."),
            ("Flag Sharing", "Sharing flags or hints between teams is strictly prohibited."),
        ],
    },
    {
        "id": 6,
        "slug": "circuit-solving",
        "category": "circuit",
        "title": "Circuit Solving",
        "badge_label": "Circuit Solving",
        "tagline": "First Come, First Serve. A solo contest where university students analyze and solve electrical and electronic circuit problems with speed and accuracy, competing for BDT 6,000 in prizes.",
        "description": "Circuit Solving — Dr. M I Patwari National Fest 2027\n\nA solo onsite engineering contest testing participants on analog & digital circuit analysis, breadboard implementation, logic gates, and troubleshooting.\n\nRegistration Fee: BDT 300\nTotal Prize Pool: BDT 6,000",
        "eligibility": "Open to all university & college students",
        "team_size_min": 1,
        "team_size_max": 1,
        "registration_fee": 300,
        "fee_display": "",
        "prize_pool": 6000,
        "max_slots": 100,
        "registration_deadline": "2027-01-05T23:59:00+06:00",
        "venue": "EEE Lab, Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 0,
        "skip_payment": 0,
        "is_fixed": 0,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 4,
        "prizes": [("Champion", "৳3,000"), ("1st Runner-up", "৳2,000"), ("2nd Runner-up", "৳1,000")],
        "rules": [
            ("Solo Entry", "Individual participation only."),
            ("Lab Safety", "Follow component handling and power supply voltage limits during practical rounds."),
        ],
    },
    {
        "id": 17,
        "slug": "datathon-2027",
        "category": "datathon",
        "title": "Datathon",
        "badge_label": "Datathon",
        "tagline": "Teams of 2 analyse real-world data and build predictive models in a Kaggle online preliminary, with the top 10 teams advancing to the onsite final at Dhaka International University.",
        "description": "Datathon — Dr. M I Patwari National Fest 2027\n\nTeams of 1–2 participants analyze real-world datasets, engineer features, and build predictive ML models in an online Kaggle preliminary, followed by a 10-team onsite final.\n\nInitial Registration: Free\nOnsite Final Fee (after selected): BDT 1,200\nTotal Prize Pool: BDT 16,000",
        "eligibility": "Open to all university students",
        "team_size_min": 1,
        "team_size_max": 2,
        "registration_fee": 0,
        "fee_display": "Initial: Free · Onsite (after selected): ৳1200",
        "prize_pool": 16000,
        "max_slots": 10,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 0,
        "skip_payment": 1,
        "is_fixed": 1,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 5,
        "prizes": [("Champion", "৳8,000"), ("1st Runner-up", "৳5,000"), ("2nd Runner-up", "৳3,000")],
        "rules": [
            ("Reproducibility", "Selected finalists must submit clean Jupyter notebooks / Python scripts for verification."),
            ("No External Leakage", "Use only the provided dataset unless explicitly allowed in the problem statement."),
        ],
    },
    {
        "id": 3,
        "slug": "cp",
        "category": "cp",
        "title": "Programming Contest",
        "badge_label": "Programming Contest",
        "tagline": "First come, First Serve. Exclusively for DIU students: solve algorithmic problems, race the clock and climb the leaderboard! A solo, onsite programming contest",
        "description": "Programming Contest — Dr. M I Patwari National Fest 2027\n\nExclusively for Dhaka International University students! Individual competitive programming battle testing algorithms, data structures, math, and speed under ICPC-style judging.\n\nRegistration Fee: BDT 500\nTotal Prize Pool: BDT 8,000",
        "eligibility": "Exclusively for Dhaka International University students",
        "team_size_min": 1,
        "team_size_max": 1,
        "registration_fee": 500,
        "fee_display": "",
        "prize_pool": 8000,
        "max_slots": 20,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "CSE Lab, Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 1,
        "is_hackathon": 0,
        "skip_payment": 0,
        "is_fixed": 0,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 6,
        "prizes": [("Champion", "৳4,000"), ("1st Runner-up", "৳2,500"), ("2nd Runner-up", "৳1,500")],
        "rules": [
            ("DIU Exclusive", "Only active Dhaka International University students are eligible."),
            ("No AI / Internet", "AI assistants and unauthorized internet access are strictly forbidden during the contest."),
        ],
    },
    {
        "id": 14,
        "slug": "project-showcasing-2027",
        "category": "project",
        "title": "Project Showcasing",
        "badge_label": "Project Showcasing",
        "tagline": "A project showcase where three-member university and college teams demonstrate hardware, software or hybrid solutions to real-world problems, competing for BDT 16,000 in prizes.",
        "description": "Project Showcasing — Dr. M I Patwari National Fest 2027\n\nPresent innovative hardware, software, IoT, or hybrid engineering projects solving real-world problems before an industry and academic judging panel.\n\nInitial Proposal: Free\nOnsite Final Fee (after selected): BDT 1,500\nTotal Prize Pool: BDT 16,000",
        "eligibility": "Open to all university & college students",
        "team_size_min": 1,
        "team_size_max": 3,
        "registration_fee": 0,
        "fee_display": "Initial: Free · Onsite (after selected): ৳1500",
        "prize_pool": 16000,
        "max_slots": 10,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 1,
        "skip_payment": 0,
        "is_fixed": 1,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 7,
        "prizes": [("Champion", "৳8,000"), ("1st Runner-up", "৳5,000"), ("2nd Runner-up", "৳3,000")],
        "rules": [
            ("Working Demo", "Teams must demonstrate a live working prototype onsite."),
            ("Team Size", "1 to 3 members per team."),
        ],
    },
    {
        "id": 15,
        "slug": "poster-presentation-2027",
        "category": "poster",
        "title": "Poster Presentation",
        "badge_label": "Poster Presentation",
        "tagline": "Present your research, technical concept, or engineering design visually.",
        "description": "Poster Presentation — Dr. M I Patwari National Fest 2027\n\nShowcase academic research, system architectures, or innovative technical proposals visually and defend your methodology before judges.\n\nInitial Submission: Free\nOnsite Final Fee (after selected): BDT 1,200\nTotal Prize Pool: BDT 15,000",
        "eligibility": "Open to all university & college students",
        "team_size_min": 1,
        "team_size_max": 2,
        "registration_fee": 0,
        "fee_display": "Initial: Free · Onsite (after selected): ৳1200",
        "prize_pool": 15000,
        "max_slots": 10,
        "registration_deadline": "2026-12-31T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 1,
        "fixed_university": 0,
        "is_hackathon": 1,
        "skip_payment": 0,
        "is_fixed": 1,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 8,
        "prizes": [("Champion", "৳7,500"), ("1st Runner-up", "৳4,500"), ("2nd Runner-up", "৳3,000")],
        "rules": [
            ("Poster Format", "Standard A1 vertical poster printed cleanly for onsite display."),
            ("Original Work", "Plagiarized research or uncredited figures will be disqualified."),
        ],
    },
    {
        "id": 1,
        "slug": "it-quiz-2027",
        "category": "it_quiz",
        "title": "IT Quiz Championship",
        "badge_label": "IT Quiz Championship",
        "tagline": "First Come, First Serve. Topics: Computer fundamentals, programming, networking, databases, cyber security, AI and tech history",
        "description": "IT Quiz Championship — Dr. M I Patwari National Fest 2027\n\nFast-paced individual quiz testing breadth and speed across computer fundamentals, programming, networking, databases, cybersecurity, AI, and tech history.\n\nRegistration Fee: BDT 100\nTotal Prize Pool: BDT 3,000",
        "eligibility": "Open to all university & college students",
        "team_size_min": 1,
        "team_size_max": 1,
        "registration_fee": 100,
        "fee_display": "",
        "prize_pool": 3000,
        "max_slots": 100,
        "registration_deadline": "2027-01-05T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 0,
        "fixed_university": 0,
        "is_hackathon": 0,
        "skip_payment": 0,
        "is_fixed": 0,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 9,
        "prizes": [("Champion", "৳1,500"), ("1st Runner-up", "৳1,000"), ("2nd Runner-up", "৳500")],
        "rules": [
            ("Individual Format", "Solo participants compete across MCQ and buzzer/written rounds."),
            ("No Devices", "Mobile phones and smartwatches are not permitted during the quiz."),
        ],
    },
    {
        "id": 2,
        "slug": "math-olympiad-2027",
        "category": "math_olympiad",
        "title": "Math Olympiad",
        "badge_label": "Math Olympiad",
        "tagline": "First Come, First Serve. Individual mathematical problem-solving & analytical reasoning challenge.",
        "description": "Math Olympiad — Dr. M I Patwari National Fest 2027\n\nIndividual problem-solving contest spanning combinatorics, number theory, algebra, geometry, and discrete mathematics.\n\nRegistration Fee: BDT 100\nTotal Prize Pool: BDT 3,000",
        "eligibility": "Open to all university & college students",
        "team_size_min": 1,
        "team_size_max": 1,
        "registration_fee": 100,
        "fee_display": "",
        "prize_pool": 3000,
        "max_slots": 100,
        "registration_deadline": "2027-01-05T23:59:00+06:00",
        "venue": "Dhaka International University",
        "event_date": "23-24 January, 2027",
        "is_registration_open": 1,
        "is_tshirt": 0,
        "fixed_university": 0,
        "is_hackathon": 0,
        "skip_payment": 0,
        "is_fixed": 0,
        "is_featured": 1,
        "is_active": 1,
        "sort_order": 10,
        "prizes": [("Champion", "৳1,500"), ("1st Runner-up", "৳1,000"), ("2nd Runner-up", "৳500")],
        "rules": [
            ("Individual Entry", "Solo participation only. Calculators are not allowed unless specified."),
        ],
    },
]

GUEST_SECTIONS_SEED = [
    {
        "id": 3,
        "title": "Chief Patron",
        "subtitle": "",
        "sort_order": 0,
        "guests": [
            {
                "id": 3,
                "name": "Barrister Shameem Haider Patwary",
                "role": "Chairman, Board of Trustees, Dhaka International University.",
                "bio": "Barrister Shameem Haider Patwary is a distinguished legal professional and former Member of Parliament for Gaibandha-1 (Sundargonj). With a robust career in law and a commitment to social and educational initiatives, he has established himself as a prominent figure in Bangladesh. He currently heads Patwary Jurists and Associates, a reputable law firm based in Rupayan Karim Tower, Dhaka, where he leads a team dedicated to delivering comprehensive legal services. Barrister Patwary's academic journey is marked by excellence and achievement. He holds a BVC (PG Diploma in Professional & Legal Skills) from the Inns of Court School of Law, City University, London, and a PG Certificate in Intellectual Property Law from the University of London. He also earned his LL.B (Hons) from both the University of London and Dhaka International University, graduating with top honors. Additionally, he completed a Diploma in Human Rights with distinction from the Humanist & Ethical Association of Bangladesh in collaboration with Dhaka International University.",
                "photo": "/static/images/1000029686.webp",
                "links": [],
            }
        ],
    },
    {
        "id": 2,
        "title": "Guests of Honor",
        "subtitle": "",
        "sort_order": 1,
        "guests": [
            {
                "id": 2,
                "name": "Prof. Dr. Mohammad Kaykobad",
                "role": "Distinguished Professor Department of Computer Science and Engineering, Brac University.",
                "bio": "Professor Kaykobad served as a Professor of the Department of Computer Science and Engineering at Bangladesh University of Engineering and Technology (BUET) from 1997 onwards. He was awarded the Gold Medal for contribution to ICT Education by the Bangladesh Computer Society in 2005. In 2006 he won the Bangladesh Academy of Science’s Gold Medal for physical sciences. He was a pioneer in introducing competitive programming to Bangladesh. He led the BUET team to the ACM Finals numerous times and his 2000 team finished 11th in the world in 2000. He was awarded the Best Coach Award at the ACM ICPC Finals in 2002. In 2013 he was awarded the Senior Coach Award at the ACM ICPC Finals in St. Petersburg. He was also responsible for starting the Math Olympiad and Informatics Olympiad and Science Olympiad in Bangladesh. He has worked as a Director of the Dhaka and Chittagong Stock Exchanges for many years and is a member of the Academic Councils and Syndicates of several universities.\n\nDr. Kaykobad was a Visiting Professor at the Department of Computer Science and Engineering, the Chinese University of Hong Kong during the years 2000 and 2001.",
                "photo": "/static/images/1000029685.png",
                "links": [],
            }
        ],
    },
    {
        "id": 4,
        "title": "Judge",
        "subtitle": "",
        "sort_order": 2,
        "guests": [
            {
                "id": 4,
                "name": "Khandaker Mohammad Mohi Uddin",
                "role": "Assitant Professor, Department of Computer Science and Engineering, Southeast University.",
                "bio": "Khandaker Mohammad Mohi Uddin is an academic researcher and Assistant Professor in the Department of Computer Science and Engineering at Southeast University (SEU). He previously served as an Assistant Professor in the Department of CSE at Dhaka International University (DIU), contributing to the academic community through teaching and research.\n\nHe completed both his B.Sc. and M.Sc. (Research) in Computer Science and Engineering from Jagannath University, where he built a strong foundation in computational sciences.\n\nRecognized among the world's top 2% of scientists in 2026 (based on the Elsevier Data Repository) and named Champion at the Post Graduate Research Showcase 2026 organized by the Department of CSE at BUET, he has published more than fifty research articles in globally reputed journals and conferences. One of his significant contributions is the establishment of the concept of multivalued DNA computing, which has opened new avenues in the realm of computational biology and DNA-based computations. His research spans a wide range of topics, including Machine Learning, Deep Learning, Computer Vision, DNA Computing, and the Internet of Things (IoT).\n\nIn addition to his research, he has actively contributed to the academic community by serving as a technical committee member and reviewer for several international journals and conferences.",
                "photo": "/static/images/unnamed.jpg",
                "links": [{"label": "Website", "url": "https://sites.google.com/view/kmmuddin/home"}],
            },
            {
                "id": 5,
                "name": "Md. Mahabubur Rahman",
                "role": "Lecturer, Department of Computer Science and Engineering, Bangladesh University of Professionals (BUP)",
                "bio": "Md. Mahabubur Rahman is a Lecturer in the Department of Computer Science and Engineering within the Faculty of Science & Technology (FST) at the Bangladesh University of Professionals (BUP), located in Mirpur Cantonment, Dhaka.\n\nHe completed his Honors and Master's degrees at Noakhali Science and Technology University (NSTU), following his HSC at St. Joseph Higher Secondary School & College and his SSC at Monipur High School & College.\n\nHis research interests encompass Data Science, Complex Network Theory, Artificial Intelligence, Machine Learning, and Deep Learning.",
                "photo": "/static/images/52347.jpeg",
                "links": [{"label": "Website", "url": "https://bup.edu.bd/faculty-member/details/956"}],
            },
            {
                "id": 6,
                "name": "Md. Ayon Mia",
                "role": "Lecturer, Department of Computer Science and Engineering, Southeast University",
                "bio": "Md. Ayon Mia is a Lecturer in the Department of Computer Science and Engineering at Southeast University, Bangladesh. He previously served as a Lecturer at Dhaka International University (DIU). He received his B.Sc. in Computer Science and Engineering from Chittagong University of Engineering & Technology (CUET).\n\nHis research focuses on developing transformer-based and hybrid frameworks for practical AI systems, particularly in low-resource settings, including NLP, Large Language Models, Multimodal Learning, and Trustworthy AI.",
                "photo": "/static/images/901294634_2335230177296674_840259368284851738_n.avif.jpeg",
                "links": [{"label": "Website", "url": "https://cse.seu.edu.bd/employee/profile/MDAzNTIw"}],
            },
        ],
    },
    {
        "id": 5,
        "title": "Industry Talk",
        "subtitle": "",
        "sort_order": 3,
        "guests": [
            {
                "id": 7,
                "name": "Mehedi Hasan",
                "role": "Senior Software Engineer at Brain Station 23",
                "bio": "Mehedi Hasan is a Senior Software Engineer at Brain Station 23 in Dhaka, Bangladesh, specializing in building scalable, high-performance web applications with Angular and React. With over six years of industry experience across Brain Station 23 and AITS Idea Ltd., he has delivered enterprise, e-commerce, ERP/POS, and data visualization solutions while mentoring junior developers.\n\nHe holds a Bachelor's degree in Computer Science & Engineering from Dhaka International University (2017–2020).",
                "photo": "/static/images/1672683686295.jpeg",
                "links": [{"label": "LinkedIn", "url": "https://www.linkedin.com/in/mehaxan/"}],
            },
            {
                "id": 8,
                "name": "Rejaul Karim",
                "role": "Senior Software Engineer at BJIT",
                "bio": "Rejaul Karim is a Senior Software Engineer at BJIT in Dhaka, Bangladesh, specializing in backend engineering with Java (8 to 21), Spring Boot (2 and 3), Spring Security, MySQL, Oracle, and AWS. With over six years of industry experience across BJIT and Jingokit, he focuses on building secure REST APIs, batch processing systems, payment gateway integrations, and legacy system migrations.\n\nHe holds a Bachelor of Science in Computer Science and Engineering from Dhaka International University (2017–2020).",
                "photo": "/static/images/1793782597443.png",
                "links": [{"label": "LinkedIn", "url": "https://www.linkedin.com/in/rktirtho/"}],
            },
            {
                "id": 9,
                "name": "Adil Mahmoud Rion",
                "role": "Product Engineer at 10 Minute School",
                "bio": "Adil Mahmoud Rion is a Software Engineer I at 10 Minute School in Dhaka, Bangladesh, focusing on backend engineering, microservices, and scalable web applications with TypeScript, Node.js, NestJS, Express.js, SQL/NoSQL databases, and Next.js.\n\nHe earned his B.Sc. in Computer Science and Engineering from Dhaka International University (2021–2025), and was recognized as an Honorable Mention Global Finalist at the NASA International Space Apps Challenge 2025.",
                "photo": "/static/images/1789312385731.png",
                "links": [{"label": "LinkedIn", "url": "https://www.linkedin.com/in/adilrion/"}],
            },
        ],
    },
]

SPONSOR_SECTIONS_SEED = [
    {"id": 1, "title": "Supported By", "sort_order": 0},
    {"id": 3, "title": "Coordinated By", "sort_order": 1},
    {"id": 2, "title": "Organised By", "sort_order": 2},
    {"id": 4, "title": "Tech Partner", "sort_order": 3},
]

SPONSORS_SEED = [
    {"id": 2, "section_id": 1, "name": "Google Developer Group", "description": "", "website": "https://gdg.community.dev/", "logo": "/static/images/blob_EPay46z_PlE6KcR_6SrWQk7.webp", "sort_order": 0},
    {"id": 3, "section_id": 1, "name": "DIU CSE Alumni Association", "description": "", "website": "https://csediualumni.com/", "logo": "/static/images/28cbbcf7-b264-457c-9457-b82f22c4710f.png", "sort_order": 1},
    {"id": 6, "section_id": 3, "name": "DIU Conputer Programming Club", "description": "", "website": "https://diucpc.com/", "logo": "/static/images/cpc_logo.png", "sort_order": 0},
    {"id": 8, "section_id": 3, "name": "EEE Club DIU", "description": "", "website": "", "logo": "/static/images/WhatsApp_Image_2026-12-08_at_01.06.19.jpeg", "sort_order": 1},
    {"id": 9, "section_id": 3, "name": "DIU Robotics Club", "description": "", "website": "", "logo": "/static/images/DIUROBOTICSCLUB_LOGO.jpg.png", "sort_order": 2},
    {"id": 10, "section_id": 3, "name": "Cyber  Security Club-DIU", "description": "", "website": "https://diu.ac/", "logo": "/static/images/WhatsApp_Image_2026-12-13_at_04.36.28.png", "sort_order": 3},
    {"id": 5, "section_id": 2, "name": "Dept of CSE", "description": "", "website": "", "logo": "/static/images/department_logo.png", "sort_order": 0},
    {"id": 7, "section_id": 2, "name": "Dept of EEE", "description": "", "website": "", "logo": "/static/images/WhatsApp_Image_2026-12-13_at_04.37.39.jpeg", "sort_order": 1},
    {"id": 11, "section_id": 4, "name": "Brace Laboratory", "description": "Brace Laboratory is a leading software development company dedicated to transforming ideas into digital reality.", "website": "https://www.bracelaboratory.com/", "logo": "/static/images/Untitled_Design_1.png", "sort_order": 0},
]

PAYMENT_INFOS_SEED = [
    {"id": 1, "method": "Bkash", "number": "01726680532", "description": "Send Money (Personal)", "contest_ids": [9, 8, 6, 3, 14, 15, 1, 2]},
    {"id": 2, "method": "Nagad", "number": "01726680532", "description": "Send Money", "contest_ids": [9, 8, 6, 3, 14, 15, 1, 2]},
]

SUPPORTS_SEED = [
    {"id": 3, "name": "Al Noman Robin", "phone": "01774139359", "email": "alnomanrobin@gmail.com", "contest_ids": [8]},
    {"id": 2, "name": "Asraful Islam Sharthak", "phone": "01644380924", "email": "sharthak019@gmail.com", "contest_ids": [9, 17, 14, 15, 1, 2]},
    {"id": 4, "name": "Farhad Hosen", "phone": "01407396462", "email": "farhadhosen613@gmail.com", "contest_ids": [18]},
    {"id": 1, "name": "Md. Mehedi Hasan", "phone": "01403005254", "email": "meetmehedi1@gmail.com", "contest_ids": [9, 6, 17, 3, 14, 15, 1, 2]},
    {"id": 5, "name": "Rafsanul Rifat", "phone": "01987184247", "email": "rafsan.cse.47@gmail.com", "contest_ids": [9, 14, 15, 1, 2]},
]

ANTIQUITIES_SEED = [
    {
        "title": "Fall Fest 2024",
        "description": "Fall Fest 2024 was successfully held on 3–4 December at Dhaka International University. The event brought together industry experts from leading organizations, including Brain Station, BRAC IT, BASIS, and others.\n\nStudents participated in professional workshops, insightful seminars on emerging technology trends, and an on-campus job fair featuring valuable career opportunities. Fall Fest created a meaningful platform for students to connect with industry leaders, expand their networks, and explore future pathways in software and IT.",
        "images": [
            "/static/images/485731742_1660616124750383_3334489448459281581_n.jpg",
            "/static/images/485768630_1660790171399645_8965053968017450576_n.jpg",
            "/static/images/485052002_1660790504732945_994424546992852819_n.jpg",
            "/static/images/485052002_1660791244732871_5716624729599669742_n.jpg",
            "/static/images/485121299_1660790178066311_8849096042171214127_n.jpg",
            "/static/images/485180904_1660791348066194_2043919447858953920_n.jpg",
            "/static/images/485358518_1660791344732861_2115531397876998441_n.jpg",
            "/static/images/485370756_1660791418066187_657291428900710418_n.jpg",
            "/static/images/485765975_1660790181399644_2305322913491094273_n.jpg",
        ],
        "sort_order": 0,
    },
    {
        "title": "Spring Fest 2024",
        "description": "",
        "images": [
            "/static/images/484218185_1656762858469043_3662410550785248500_n.jpg",
            "/static/images/484226171_1656762628469066_6835095410151959702_n.jpg",
        ],
        "sort_order": 1,
    },
    {
        "title": "Dhaka International University IT Carnival 2022",
        "description": "DIU CPC successfully organized the DIU Intra University IT Carnival 2022 on 11–12 March at Dr. M. I. Patwari Auditorium, Dhaka International University. The carnival brought students together through project and poster competitions, programming contests, quizzes, and digital art activities. Supported by the DIU CodeChef Chapter and DIU BASIS Students’ Forum, the event celebrated creativity, innovation, and technical excellence.",
        "images": [
            "/static/images/470164626_1339371337426422_2664181701264299462_n.jpg",
            "/static/images/470197406_1339372547426301_3757690271325195195_n.jpg",
            "/static/images/470206446_1339368440760045_5318742185879826176_n.jpg",
        ],
        "sort_order": 2,
    },
    {
        "title": "National  IT Carnival 2020",
        "description": "Dhaka International University’s IT Carnival 2020, held on January 22–23 at 66 Green Road, Dhaka-1205. The carnival featured a Video Contest, Poster Presentation, Project Showcasing, Datathon, Rubik’s Cube Solving, Tech Olympiad, Idea Contest, and Job Fair.",
        "images": ["/static/images/82278795_164508991579335_8049740942975959040_n_gdigdXa.jpg"],
        "sort_order": 3,
    },
]

DEFAULT_EXAM_RULES = [
    "Do not switch tabs, minimize, or leave the exam window.",
    "Copying text or taking screenshots is strictly prohibited.",
    "Unanswered questions will be marked as wrong.",
    "Your answers will be auto-submitted when the timer ends.",
]


def seed_database() -> None:
    with transaction.atomic(), connection.cursor() as cur:
        cur.execute("SELECT COUNT(*) FROM users")
        if cur.fetchone()[0] == 0:
            cur.execute(
                "INSERT INTO users (username, password_hash, role, full_name, created_at) VALUES (%s, %s, %s, %s, datetime('now'))",
                ["Mushfiq", hash_password("admin123"), "manager", "Mushfiq (Organizer)"],
            )
            cur.execute(
                "INSERT INTO users (username, password_hash, role, full_name, created_at) VALUES (%s, %s, %s, %s, datetime('now'))",
                ["teacher", hash_password("teacher123"), "teachers", "Faculty Coordinator"],
            )

        cur.execute("SELECT COUNT(*) FROM contests")
        if cur.fetchone()[0] == 0:
            for c in CONTESTS_SEED:
                cur.execute(
                    """
                    INSERT INTO contests (
                        id, slug, category, title, badge_label, tagline, description,
                        rules_book_url, eligibility, team_size_min, team_size_max,
                        registration_fee, fee_display, prize_pool, max_slots,
                        registration_deadline, venue, event_date, is_registration_open,
                        is_tshirt, fixed_university, is_hackathon, skip_payment,
                        is_fixed, is_featured, is_active, sort_order
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    [
                        c["id"], c["slug"], c["category"], c["title"], c["badge_label"],
                        c["tagline"], c["description"], "", c["eligibility"],
                        c["team_size_min"], c["team_size_max"], c["registration_fee"],
                        c["fee_display"], c["prize_pool"], c["max_slots"],
                        c["registration_deadline"], c["venue"], c["event_date"],
                        c["is_registration_open"], c["is_tshirt"], c["fixed_university"],
                        c["is_hackathon"], c["skip_payment"], c["is_fixed"],
                        c["is_featured"], c["is_active"], c["sort_order"],
                    ],
                )
                for idx, (pname, pamt) in enumerate(c["prizes"]):
                    cur.execute(
                        "INSERT INTO contest_prizes (contest_id, prize_name, prize_amount, sort_order) VALUES (%s, %s, %s, %s)",
                        [c["id"], pname, pamt, idx],
                    )
                for idx, (rtitle, rdesc) in enumerate(c["rules"]):
                    cur.execute(
                        "INSERT INTO contest_rules (contest_id, rule_title, rule_description, sort_order) VALUES (%s, %s, %s, %s)",
                        [c["id"], rtitle, rdesc, idx],
                    )
                cur.execute(
                    "INSERT INTO exam_configs (contest_id, start_time, end_time, is_published, answers_published, tab_switch_warning, exam_rules_json) VALUES (%s, '', '', 1, 0, 'Switching tabs or leaving the exam window is not allowed during the exam!', %s)",
                    [c["id"], json.dumps(DEFAULT_EXAM_RULES)],
                )

        cur.execute("SELECT COUNT(*) FROM payment_infos")
        if cur.fetchone()[0] == 0:
            for pi in PAYMENT_INFOS_SEED:
                cur.execute(
                    "INSERT INTO payment_infos (id, method, number, description, is_active, created_at) VALUES (%s, %s, %s, %s, 1, datetime('now'))",
                    [pi["id"], pi["method"], pi["number"], pi["description"]],
                )
                for cid in pi["contest_ids"]:
                    cur.execute(
                        "INSERT INTO payment_info_contests (payment_info_id, contest_id) VALUES (%s, %s)",
                        [pi["id"], cid],
                    )

        cur.execute("SELECT COUNT(*) FROM support_infos")
        if cur.fetchone()[0] == 0:
            for si in SUPPORTS_SEED:
                cur.execute(
                    "INSERT INTO support_infos (id, name, phone, email, is_active) VALUES (%s, %s, %s, %s, 1)",
                    [si["id"], si["name"], si["phone"], si["email"]],
                )
                for cid in si["contest_ids"]:
                    cur.execute(
                        "INSERT INTO support_info_contests (support_info_id, contest_id) VALUES (%s, %s)",
                        [si["id"], cid],
                    )

        cur.execute("SELECT COUNT(*) FROM guest_sections")
        if cur.fetchone()[0] == 0:
            for gs in GUEST_SECTIONS_SEED:
                cur.execute(
                    "INSERT INTO guest_sections (id, title, subtitle, sort_order, is_active) VALUES (%s, %s, %s, %s, 1)",
                    [gs["id"], gs["title"], gs["subtitle"], gs["sort_order"]],
                )
                for idx, g in enumerate(gs["guests"]):
                    cur.execute(
                        "INSERT INTO guests (id, section_id, name, role, bio, photo, links_json, is_active, sort_order) VALUES (%s, %s, %s, %s, %s, %s, %s, 1, %s)",
                        [g["id"], gs["id"], g["name"], g["role"], g["bio"], g["photo"], json.dumps(g["links"]), idx],
                    )

        cur.execute("SELECT COUNT(*) FROM sponsor_sections")
        if cur.fetchone()[0] == 0:
            for ss in SPONSOR_SECTIONS_SEED:
                cur.execute(
                    "INSERT INTO sponsor_sections (id, title, sort_order, is_active) VALUES (%s, %s, %s, 1)",
                    [ss["id"], ss["title"], ss["sort_order"]],
                )
            for sp in SPONSORS_SEED:
                cur.execute(
                    "INSERT INTO sponsors (id, section_id, name, description, website, logo, is_active, sort_order) VALUES (%s, %s, %s, %s, %s, %s, 1, %s)",
                    [sp["id"], sp["section_id"], sp["name"], sp["description"], sp["website"], sp["logo"], sp["sort_order"]],
                )

        cur.execute("SELECT COUNT(*) FROM antiquities")
        if cur.fetchone()[0] == 0:
            for ant in ANTIQUITIES_SEED:
                cur.execute(
                    "INSERT INTO antiquities (title, description, images_json, sort_order) VALUES (%s, %s, %s, %s)",
                    [ant["title"], ant["description"], json.dumps(ant["images"]), ant["sort_order"]],
                )

        cur.execute(
            "INSERT OR IGNORE INTO site_settings (key, value) VALUES ('club_partner_whatsapp_url', %s)",
            ["https://chat.whatsapp.com/JqK7J5pxDik79sptW1GZPh?s=qt&p=a&iam=2"],
        )
