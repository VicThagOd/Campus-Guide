// src/app/components/jamb/JambPrescribedTexts.tsx
// Prescribed UTME Texts Reader & Question Drill Hub (Dropdown Selector + Full-Width Reader)

import React, { useState } from "react";
import { PiArrowLeftBold, PiBookOpenTextBold, PiPlayBold } from "react-icons/pi";

export interface PrescribedTextEntry {
  key: string;
  category: "english" | "literature";
  subCategory?: string;
  title: string;
  author: string;
  years: string;
  questionCount: number;
  synopsis: string;
  characters?: string[];
  themes: string[];
  chapters: { title: string; summary: string }[];
  fullChapters?: { title: string; body: string[] }[];
}

export const PRESCRIBED_TEXTS: PrescribedTextEntry[] = [
  // ===================== USE OF ENGLISH =====================
  {
    key: "wounds-to-wings",
    category: "english",
    subCategory: "Active UTME Novel",
    title: "Wounds to Wings",
    author: "Samuel Adekoya",
    years: "2026 - 2027",
    questionCount: 100,
    synopsis:
      "Following the sudden death of his father from an asphyxiating seizure, a brilliant young student named Ade faces severe destitution, betrayal, and homelessness under his uncle and aunt. Through graphic design training, loyal mentorship, and medical school, Ade becomes a renowned ophthalmologist who ultimately restores his estranged aunt's sight and reconciles his family.",
    characters: [
      "Ade Deji (Protagonist and aspiring ophthalmologist)",
      "Uncle Deji (Ade's uncle who takes him in after his father's death)",
      "Mrs Deji (Ade's harsh aunt who later goes blind)",
      "Simi (Ade's kind-hearted and supportive cousin)",
      "Mr Fredrick (Ade's wise mentor and school counselor)",
      "Mr Nagoma (Loyal and philosophical hotel gateman)",
      "Jerry (Ade's former school friend who turns to armed robbery)",
      "Mrs Bunmi Akintude (Ade's adoptive mother and benefactor)",
      "Dr Eze (Skilled ophthalmologist who assists Ade in surgery)",
    ],
    themes: [
      "Resilience and Overcoming Adversity",
      "Moral Integrity vs Get-Rich-Quick Syndrome",
      "The Power of Mentorship and Education",
      "Family Betrayal and Redemption",
      "Discipline as the Engine of Sustainable Success",
    ],
    chapters: [
      {
        title: "Chapter 1: Reality Check",
        summary:
          "Ade's celebratory trip to the zoo with his father and Uncle Deji turns into tragedy when his father suffers a fatal choking seizure from asphyxia due to laryngospasm. Amidst the hospital waiting room chaos, Ade flashes back to a conversation with his secondary school friend Jerry regarding societal pressures, illicit wealth, and the true meaning of success. Ade's father shares philosophical lessons on discipline, potential, and the parable of Ara and Agbara before the chapter closes on impending grief.",
      },
      {
        title: "Chapter 2: Fragility",
        summary:
          "Following his father's sudden death and mortuary deposit, Ade confronts the harsh finality of mortality and prepares to relocate to Uncle Deji's home. He reflects on his ambition to become an ophthalmologist, inspired by an encounter with a talented blind drummer at a company talent hunt. An official autopsy confirms his father's cause of death, and Ade is introduced to his cousins David and Simi.",
      },
      {
        title: "Chapter 3: The Tides",
        summary:
          "Ade arrives at Uncle Deji's house, greeted by Mrs Deji and Simi while David is away at university. Sidelined from formal schooling for a year, Ade chooses to learn graphic design from Mr Gideon instead of chasing quick menial wages. After financial betrayal by Mrs Deji, who misrepresents his earnings, Ade is forced into street hawking while Simi secretly supplies him with medical textbooks every Friday.",
      },
      {
        title: "Chapter 4: Reasons and Reality",
        summary:
          "Ade visits his counselor Mr Fredrick, who teaches him time management, daily planning, and having reasons bigger than one's reality through the parable of the wounded hunter and the wolf. Upon returning home, Ade is falsely accused of drug dealing when Mrs Deji finds a packet of cocaine in his bag while searching for her missing golden necklace. Driven out by Uncle Deji under threat of police arrest, Ade is left homeless.",
      },
      {
        title: "Chapter 5: Through the Milestone",
        summary:
          "Wandering the streets in despair, Ade rests outside The Pathfinder Orphanage where his mother grew up, finding renewed inner strength before running into his old friend Jerry. Jerry takes him to a lavish hideout and reveals he is now an armed robber, attempting to recruit Ade into his syndicate. When Ade refuses, Jerry's armed thugs threaten him at gunpoint before Ade makes a narrow escape into the night.",
      },
      {
        title: "Chapter 6: Gratitude",
        summary:
          "Ade wakes up outside a hotel gate and is taken in by the compassionate Hausa gateman, Nagoma Maikasua, who shares food and shelter with him. Nagoma offers deep philosophical insights about human nature, comparing people to books that should not be judged by their covers. Encouraged by Nagoma's mentorship, Ade embraces the discipline of gratitude even in hardship.",
      },
      {
        title: "Chapter 7: The Verdict",
        summary:
          "Ade attends a high-profile murder trial involving hotel CEO Mrs Bunmi, where Barrister Otche cross-examines witnesses about a poisoned drink that killed Mrs Clara. During the hearing, Mr Nagoma identifies a witness as a traitor, and Ade spots Mr Dominic - the man he saw leaving the hotel on the night of the murder - sitting in the courtroom. Ade slips out with Nagoma to expose Dominic as the true culprit, triggering a breakthrough in the trial.",
      },
      {
        title: "Chapter 8: The Written Words",
        summary:
          "Following the resolution of the murder trial, Mrs Bunmi legally adopts Ade and sponsors his education. Ade enrolls in university to study medicine and surgery, graduates, specializes in ophthalmology, and establishes a respected private eye hospital. Through Mrs Bunmi's support and his own relentless discipline, Ade transforms his destiny and fulfills his calling.",
      },
      {
        title: "Chapter 9: The Four Letters of 'Love'",
        summary:
          "Now an accomplished doctor and hospital founder, Ade embarks on a charitable prison outreach with Mrs Bunmi and Mr Nagoma. During the drive, they discuss marriage preparation, singlehood, and the difference between true love and infatuation. Stuck in traffic along the way, Ade unexpectedly spots his cousin Simi hawking drinks on the street.",
      },
      {
        title: "Chapter 10: The Cost of Freedom",
        summary:
          "Inside the prison yard under Officer Otche and Officer Duke, Ade visits inmates and counsels an addicted prisoner named Jimmy on replacing destructive habits with positive discipline. Touring the high-risk wing, Ade and his family are shocked to find an incapacitated, bullet-wounded, and remorseful Jerry imprisoned for armed robbery. Jerry breaks down in tears over his wasted choices as Ade departs with a heavy heart.",
      },
      {
        title: "Chapter 11: Collision",
        summary:
          "Simi leads Dr Ade to her home to examine Mrs Deji, who has gone completely blind in both eyes due to surgical malpractice and untreated retinal detachment. Assisted by Dr Eze, Ade performs a delicate retinal reattachment surgery at his hospital, restoring Mrs Deji's sight. Uncle Deji and Mrs Deji beg for forgiveness, and Ade extends unconditional pardon, bringing full reconciliation and closure.",
      },
    ],
  },
  {
    key: "lekki-headmaster",
    category: "english",
    subCategory: "Active UTME Novel",
    title: "The Lekki Headmaster",
    author: "Kabir Alabi Garba",
    years: "2025 - 2026",
    questionCount: 0,
    synopsis:
      "Mr. Adewale Adebepo (Bepo), the beloved principal of Stardom Schools in Lekki, faces a painful tug-of-war between his wife Seri's ultimatum to relocate to the UK ('Japa') and his two-decade devotion to building young minds in Nigeria.",
    characters: [
      "Mr. Adewale Adebepo (Bepo / Principoo)",
      "Seri Adewale (Bepo's wife in the UK)",
      "Mrs. Ibidun Gloss (MD, Stardom Schools)",
      "Mrs. Grace Apeh (Vice Principal)",
      "Jombo (Security Guard)",
    ],
    themes: ["The 'Japa' Migration Dilemma", "Educational Leadership", "Patriotism & Identity", "Family vs Calling"],
    chapters: [
      {
        title: "Chapter 1: Dusk",
        summary:
          "The novel opens during morning assembly at Stardom Schools in Lekki, Lagos. Instead of delivering his usual uplifting charge, Principal Adewale Adebepo (fondly called Bepo or 'Principoo') breaks down and weeps uncontrollably on the podium. The unexpected display of vulnerability alarms the students, chapel prefects, teachers, and Vice Principal Mrs. Grace Apeh, immediately signaling that a deep personal crisis is unfolding behind his calm leadership.",
      },
      {
        title: "Chapter 2: The Burden of Choice",
        summary:
          "The root of Bepo's distress is revealed as a fierce tug-of-war between family duty and professional calling. His wife, Seri, who works as a nurse in the United Kingdom alongside their daughters Nike and Kike, has issued an ultimatum insisting that he resign and join them abroad. Having invested more than twenty years shaping Stardom Schools from its early days, Bepo finds the prospect of abandoning his students and life's work deeply unsettling.",
      },
      {
        title: "Chapter 3: Stardom Realities",
        summary:
          "Garba zooms in on the everyday culture and administrative discipline of Stardom Schools. Through inspection rounds led by the strict Managing Director, Mrs. Ibidun Gloss, alongside humorous encounters involving back-gate security guard Jombo and hidden staff parking arrangements, the chapter paints a vivid portrait of running an elite private school in Lagos while maintaining moral and academic standards.",
      },
      {
        title: "Chapter 4: Echoes from Abroad",
        summary:
          "Bepo reflects on conflicting stories shared by Nigerians living in the diaspora. While some accounts celebrate higher earnings and better infrastructure, others expose harsh realities of loneliness, professional downgrading, high living costs, and fractured marriages. These sobering testimonies strip away the romantic illusion surrounding relocation and sharpen Bepo's doubts.",
      },
      {
        title: "Chapter 5: Bureaucratic Red Tape",
        summary:
          "As Bepo reluctantly begins processing his travel paperwork, he collides with systemic administrative bottlenecks. From frustrating passport and visa delays to petty extortion and endless queues, the chapter illustrates how everyday institutional friction pushes otherwise patriotic Nigerian professionals toward emigration.",
      },
      {
        title: "Chapter 6: Whispers in the Staff Room",
        summary:
          "Word of Bepo's planned departure leaks across the Stardom Schools staff room, sparking divided reactions. Younger teachers view his UK move as a golden escape toward stronger currency and stability, whereas senior colleagues mourn the looming loss of a rare mentor whose integrity holds the school's moral compass steady.",
      },
      {
        title: "Chapter 7: Encounters and Farewells Begin",
        summary:
          "Final administrative handovers and quiet goodbyes commence. Bepo settles student disputes with his trademark patience and wisdom, leaving lasting counsel with prefects and junior staff who have come to regard him as a father figure rather than merely an administrator.",
      },
      {
        title: "Chapter 8: The Weight of Expectations",
        summary:
          "In quiet reflection, Bepo articulates his guiding philosophy: genuine national transformation depends on dedicated educators who remain at home to mentor young citizens. This patriotic conviction clashes head-on with the cultural and marital expectation that a husband must reunite physically with his family abroad.",
      },
      {
        title: "Chapter 9: Confronting the Mirror",
        summary:
          "Candid conversations with trusted friends force Bepo to look honestly at his own desires versus external pressure. He realizes that chasing comfort overseas without a clear sense of purpose could hollow out the very identity he spent decades building.",
      },
      {
        title: "Chapter 10: The Managing Director's Token",
        summary:
          "Recognizing Bepo's extraordinary loyalty and twenty-year impact on Stardom Schools' reputation, Managing Director Mrs. Ibidun Gloss hosts a formal send-off and presents him with a substantial farewell cheque, underscoring how deeply the institution values his stewardship.",
      },
      {
        title: "Chapter 11: The Climax of Decision",
        summary:
          "Tension reaches its peak as flight dates and final travel logistics close in. Urgent calls from Seri in London collide with Bepo's overwhelming emotional and spiritual bond to his students, bringing his internal conflict to an unavoidable breaking point.",
      },
      {
        title: "Chapter 12: Dawn",
        summary:
          "In a decisive twist, Bepo resolves not to relocate permanently, choosing instead to stay back in Nigeria and continue his calling as an educator. Echoing the title's contrast with Chapter 1 ('Dusk'), the novel closes on a hopeful 'Dawn' of renewed purpose and commitment to grassroots nation-building.",
      },
    ],
  },
  {
    key: "life-changer",
    category: "english",
    subCategory: "Past UTME Novel",
    title: "The Life Changer",
    author: "Khadija Abubakar Jalli",
    years: "2021 - 2024",
    questionCount: 22,
    synopsis:
      "Ummi recounts her university days and cautionary campus stories to her children - Omar, Teema, Jamila, and Bint - just as Omar gains admission to study Law.",
    characters: ["Ummi", "Omar", "Bint", "Salma", "Talle", "Zaki", "Habib", "Dr. Samuel Johnson"],
    themes: ["Peer Influence", "Integrity & Discipline", "Campus Life", "Consequences of Shortcuts"],
    chapters: [
      {
        title: "Chapter 1: Bint's French Lesson",
        summary:
          "Five-year-old Bint entertains her sisters Teema and Jamila by recounting how she outsmarted her meddlesome French teacher over basic greetings. Their mother, Ummi, arrives joyfully announcing that their elder brother Omar has been admitted to study Law at Ahmadu Bello University (Kongo Campus), prompting her to begin sharing real-life lessons about university culture.",
      },
      {
        title: "Chapter 2: Ummi's University Days",
        summary:
          "Ummi explains how admission, registration, and campus friendships work, fondly recalling how she met her husband during her own student days. She then introduces Salma, an intelligent and attractive young woman whose impatience and moral compromises turn her promising academic career upside down.",
      },
      {
        title: "Chapter 3: Talle, the Quiet Boy",
        summary:
          "Ummi narrates the cautionary tale of Talle, a quiet, orphaned young man from Lafayette village who falls under the influence of Zaki, a smooth-talking criminal. Lured into kidnapping a wealthy businessman's child for ransom, Talle's secrecy unravels when police track the hideout and arrest them at the District Head's palace.",
      },
      {
        title: "Chapter 4: Salma and the Police",
        summary:
          "Moving into Queen Amina Hall with roommates Ada, Tomiwa, and Ngozi, Salma rejects quiet discipline in favor of flashy attention. After accepting a ride arranged through Labaran's wealthy politician friend, Habib, she becomes entangled in compromising favors and a police encounter that damages her reputation.",
      },
      {
        title: "Chapter 5: The Chemistry Lecturer",
        summary:
          "Neglecting her coursework, Salma attempts to bribe her Chemistry lecturer, Dr. Samuel Johnson, to pass a difficult exam. When she is caught and summoned before the university disciplinary panel, Salma boldly exposes Dr. Johnson's own history of extortion, resulting in the lecturer's dismissal.",
      },
      {
        title: "Chapter 6: Exam Malpractice & Expulsion",
        summary:
          "Despite surviving earlier scrapes, Salma refuses to change her habits. During her final-year examinations, she is caught red-handed with illegal malpractice materials alongside Kolawole, leading to her immediate expulsion just one step away from graduation.",
      },
      {
        title: "Chapters 7 - 9: Redemption & Omar's Charge",
        summary:
          "Stripped of her degree and humbled by disgrace, Salma repents, embraces honest work, and eventually marries Salim, finding peace through humility. Ummi concludes her storytelling by charging Omar to guard his integrity, choose friends carefully, and remember that university is a 'life changer' for good or ill.",
      },
    ],
  },
  {
    key: "sweet-sixteen",
    category: "english",
    subCategory: "Past UTME Novel",
    title: "Sweet Sixteen",
    author: "Bolaji Abdullahi",
    years: "2019 - 2020",
    questionCount: 15,
    synopsis:
      "On her sixteenth birthday, Aliya receives a 16-page letter from her father, Mr. Bello, guiding her through adolescence, self-worth, relationships, and adulthood.",
    characters: ["Aliya", "Mr. Bello", "Bobo", "Kemi"],
    themes: ["Coming of Age", "Parent-Child Mentorship", "Self-Worth", "Wisdom & Restraint"],
    chapters: [
      {
        title: "Part 1: The Birthday Gift & The Letter",
        summary:
          "Aliya wakes up on her sixteenth birthday hoping for an elaborate party, only to receive a digital camera and a thick sixteen-page letter from her father, Mr. Bello, a thoughtful journalist. Rather than lecturing her face-to-face, he uses the letter to mark her transition from childhood into young adulthood with warmth and respect.",
      },
      {
        title: "Part 2: Beauty, Work & The Gandhi Test",
        summary:
          "Mr. Bello challenges shallow ideas of physical beauty, reminding Aliya that enduring worth comes from character, curiosity, and hard work. He introduces 'the Gandhi Test' - urging her to measure every decision against whether she would be proud if everyone knew what she was doing.",
      },
      {
        title: "Part 3: Bobo, Peer Pressure & Respect",
        summary:
          "Directly addressing Aliya's teenage crush on Bobo and school friendships with peers like Kemi, Mr. Bello counsels her on emotional boundaries. He explains why girls must value self-respect above fleeting validation and never rush into relationships out of peer pressure.",
      },
      {
        title: "Part 4: Stereotypes & Independent Thinking",
        summary:
          "In the closing pages, Mr. Bello warns Aliya against tribal, religious, and class prejudice. He encourages her to read widely, question inherited biases, and step into adulthood with empathy, courage, and an independent mind.",
      },
    ],
  },
  {
    key: "forcados",
    category: "english",
    subCategory: "Past UTME Novel",
    title: "The Last Days at Forcados High School",
    author: "A.H. Mohammed",
    years: "2014 - 2016",
    questionCount: 28,
    synopsis:
      "Final-year students at Forcados High School - Jimi Solade, Efua Coker, Anselm, and Nene Ekpo - navigate family trauma, rivalry, ambition, and loyalty.",
    characters: ["Jimi Solade", "Efua Coker", "Nene Ekpo", "Caro", "Anselm", "Wole"],
    themes: ["Friendship & Loyalty", "Family Dysfunction", "Resilience", "Adolescent Identity"],
    chapters: [
      {
        title: "Part 1: Efua's Arrival & Jimi's Burden",
        summary:
          "Bright, rebellious Efua Coker transfers into SS3 at Forcados High School, immediately drawing gossip from Caro and curiosity from Jimi Solade, the school's star athlete and scholar. Unknown to his classmates, Jimi is privately watching his beloved mother battle terminal cancer at home while his father remains emotionally distant.",
      },
      {
        title: "Part 2: Secrets, Rumours & Nene's Steadiness",
        summary:
          "Jealous of Efua's poise and Jimi's attention, Caro spreads vicious rumours that turn peers against Efua. Through the turmoil, steady and principled Nene Ekpo stands by both friends, while urging Jimi to reconcile with his estranged older brother Wole before family rifts become permanent.",
      },
      {
        title: "Part 3: Confrontation & Truth",
        summary:
          "Efua's guarded hostility is finally explained when her history of abuse at the hands of her stepfather comes to light, transforming classmates' judgement into compassion. Meanwhile, Jimi endures his mother's passing and channels his grief into preparing for his final examinations.",
      },
      {
        title: "Part 4: Valedictory & New Beginnings",
        summary:
          "At the valedictory service, broken friendships are repaired and Efua earns genuine respect for her resilience. Jimi, Nene, Anselm, and Efua leave Forcados High School scarred by loss yet strengthened for university life ahead.",
      },
    ],
  },
  {
    key: "potters-wheel",
    category: "english",
    subCategory: "Past UTME Novel",
    title: "The Potter's Wheel",
    author: "Chukwuemeka Ike",
    years: "2011 - 2013",
    questionCount: 10,
    synopsis:
      "Spoiled only son Obuechina (Obu) is sent by his father, Mazi Lazarus, to live as a houseboy under strict schoolmaster Teacher Zaccheus and Madam Udeaku to learn discipline.",
    characters: ["Obuechina (Obu)", "Mazi Lazarus", "Mama Obu", "Teacher Zaccheus", "Madam Udeaku"],
    themes: ["Discipline & Character Moulding", "Traditional vs Modern Values", "Humility", "Parental Love"],
    chapters: [
      {
        title: "Part 1: The Pampered Only Son",
        summary:
          "Born in Umuchukwu after six daughters, Obuechina (Obu) is treated like fragile royalty by his mother, Mama Obu, and his sisters, excused from chores and shielded from hardship. Alarmed that his only son is growing soft and entitled, Mazi Lazarus makes the painful decision to send Obu away to Aka.",
      },
      {
        title: "Part 2: Life Under Teacher Zaccheus",
        summary:
          "Inside Teacher Zaccheus's strict compound, Obu trades village pampering for dawn chores, fetching water, tight rations, and Madam Udeaku's sharp discipline alongside fellow wards Ada, Monday, and Polycarp. Though initially homesick and bruised by the harsh routine, Obu gradually adapts and sharpens his mind.",
      },
      {
        title: "Part 3: The Potter's Wheel Metaphor",
        summary:
          "Just as clay is shaped by pressure on a potter's wheel, hardship moulds Obu into a resourceful, top-performing pupil. Returning home to Umuchukwu on holiday, he surprises his family with newfound humility, resilience, and self-reliance.",
      },
    ],
  },
  {
    key: "in-dependence",
    category: "english",
    subCategory: "Past UTME Novel",
    title: "In Dependence",
    author: "Sarah Ladipo Manyika",
    years: "2017 - 2018",
    questionCount: 0,
    synopsis:
      "Nigerian scholar Tayo Ajayi meets Vanessa Richardson at Oxford in the 1960s; their cross-cultural romance unfolds against post-independence politics and identity.",
    characters: ["Tayo Ajayi", "Vanessa Richardson", "Yusuf", "Modupe"],
    themes: ["Post-Colonial Identity", "Cross-Cultural Love", "Academic Ambition", "Belonging"],
    chapters: [
      {
        title: "Part 1: Oxford & First Meeting",
        summary:
          "Young Nigerian scholar Tayo Ajayi arrives at Balliol College, Oxford in the early 1960s, full of optimism for newly independent Nigeria. There he meets Vanessa Richardson, an English student whose father served as a colonial officer, sparking an intense romance across racial and cultural lines.",
      },
      {
        title: "Part 2: Separation & Nigeria's Turbulence",
        summary:
          "Colonial prejudice from Vanessa's father and cultural expectations pull the couple apart. Returning to Nigeria, Tayo builds an academic career and marries Modupe, witnessing first-hand the euphoria of independence give way to military coups, civil war, and disillusionment.",
      },
      {
        title: "Part 3: Reunion & Reflection",
        summary:
          "Decades later in London and California, an older Tayo and Vanessa reconnect through their shared past. Reflecting on missed chances and endurance, the novel asks what true independence means for nations and individuals alike.",
      },
    ],
  },

  // ===================== LITERATURE IN ENGLISH (2026 - 2030) =====================
  {
    key: "anansewa",
    category: "literature",
    subCategory: "African Drama",
    title: "The Marriage of Anansewa",
    author: "Efua Sutherland",
    years: "2026 - 2030",
    questionCount: 0,
    synopsis:
      "Cunning, penniless Kwaku Ananse writes to four wealthy Ghanaian chiefs simultaneously to attract gifts for his educated daughter Anansewa, forcing him to fake her death to escape his own web.",
    characters: [
      "Kwaku Ananse",
      "Anansewa",
      "Aya (Ananse's mother)",
      "Christie",
      "Chief-Who-Is-Chief (Chief of Kokofu)",
      "The Storyteller",
    ],
    themes: ["Trickery & Deception", "Greed & Materialism", "Tradition vs Modernity", "True Love & Loyalty"],
    chapters: [
      {
        title: "Act 1: Ananse's Grand Scheme",
        summary:
          "Guided by the Storyteller's traditional Akan Anansesem framing, penniless Kwaku Ananse complains of poverty while his educated daughter Anansewa works as a typist. Determined to improve his fortune, Ananse dictates flattering marriage proposals with Anansewa's photographs to four wealthy chiefs (Sapaase, Mankye, Akatamanso, and Kokofu) to lure gifts.",
      },
      {
        title: "Act 2: Suitors & Complications",
        summary:
          "Ananse's bait works too well: all four chiefs respond enthusiastically with messengers, money, and lavish gifts. Ananse enjoys sudden wealth while frantically juggling delegations so no suitor discovers the others, even as Anansewa grows uneasy about being auctioned off.",
      },
      {
        title: "Act 3: The Fake Death Climax",
        summary:
          "Crisis hits when all four chiefs announce plans to perform the final 'head-drink' marriage rite at the same time. Trapped in his own web of lies, Ananse enlists his neighbor Christie and mother Aya to stage Anansewa's sudden 'death' so he can test which suitor truly loves her.",
      },
      {
        title: "Act 4: Resolution & True Love",
        summary:
          "Three chiefs send lukewarm condolences and back out, treating the match as a failed transaction. Only Chief-Who-Is-Chief (Chief of Kokofu) arrives in genuine heartbreak with royal burial rites. Moved by his devotion, Ananse stages Anansewa's 'resurrection' and she joyfully accepts his hand.",
      },
    ],
  },
  {
    key: "antony-cleopatra",
    category: "literature",
    subCategory: "Non-African Drama (Public Domain)",
    title: "Antony and Cleopatra",
    author: "William Shakespeare",
    years: "2026 - 2030",
    questionCount: 0,
    synopsis:
      "Roman general Mark Antony is torn between political duty in Rome alongside Octavius Caesar and his passionate, destructive love for Cleopatra, Queen of Egypt.",
    characters: ["Mark Antony", "Cleopatra", "Octavius Caesar", "Octavia", "Enobarbus", "Lepidus"],
    themes: ["Duty vs Passion", "Power & Imperial Politics", "Loyalty & Betrayal", "Honour & Tragic Fall"],
    chapters: [
      {
        title: "Act 1: Egypt's Allure & Rome's Call",
        summary:
          "In Alexandria, Mark Antony abandons Roman statecraft for Cleopatra's opulent court, drawing scorn from his soldiers. Urgent news of his wife Fulvia's death and Sextus Pompey's naval threat finally forces Antony to break away and return to Rome.",
      },
      {
        title: "Act 2: Political Alliance & Octavia",
        summary:
          "To mend his rivalry with fellow triumvir Octavius Caesar, Antony agrees to a political marriage with Caesar's virtuous sister, Octavia. Observing the fragile truce, Antony's lieutenant Enobarbus delivers his famous speech predicting that Antony can never truly leave Cleopatra.",
      },
      {
        title: "Act 3: War & The Battle of Actium",
        summary:
          "True to prophecy, Antony returns to Cleopatra and crowns her and their children rulers of eastern territories, provoking war with Octavius. At the decisive naval Battle of Actium, Cleopatra's fleet retreats mid-battle and Antony fatally follows her, sacrificing his honour and military command.",
      },
      {
        title: "Act 4: Betrayal & Antony's Death",
        summary:
          "Seeing Antony's judgement collapse, loyal Enobarbus defects to Caesar and dies of grief over his own betrayal. Believing a false message that Cleopatra has killed herself, Antony falls on his sword and is carried dying to Cleopatra's monument.",
      },
      {
        title: "Act 5: Cleopatra's Final Defiance",
        summary:
          "Captured by Octavius Caesar, Cleopatra learns he intends to parade her through Rome as a trophy of war. Refusing humiliation, she dresses in royal robes and dies from the bite of venomous asps beside her maids Charmian and Iras.",
      },
    ],
  },
  {
    key: "so-the-path",
    category: "literature",
    subCategory: "African Prose",
    title: "So the Path Does Not Die",
    author: "Pede Hollist",
    years: "2026 - 2030",
    questionCount: 0,
    synopsis:
      "Finaba (Fina) Marah grows up in Sierra Leone after her traditional initiation is halted; her journey to Freetown and the United States forces her to confront heritage, gender oppression, and belonging.",
    characters: ["Finaba (Fina) Marah", "Fina's Mother", "Baramusu (Grandmother)", "Cammy", "Pa Heddle"],
    themes: ["Cultural Identity", "Tradition vs Modernity", "FGM & Gender Oppression", "Immigrant Disillusionment"],
    chapters: [
      {
        title: "Part 1: Interrupted Initiation in the Village",
        summary:
          "After losing their eldest daughter Dimusu to complications from traditional circumcision, Fina's parents rescue young Fina mid-ceremony from the initiation bush. Though her life is saved, her grandmother Baramusu fiercely condemns the break with tradition, leaving Fina alienated in her own village.",
      },
      {
        title: "Part 2: Freetown & Education",
        summary:
          "Relocating to Freetown, Fina discovers education as a path to self-determination. Following her father's death, she lives with Pa Heddle's household and prepares for migration abroad in search of university credentials and economic stability.",
      },
      {
        title: "Part 3: America & Diaspora Realities",
        summary:
          "In the United States, Fina confronts immigrant isolation, subtle racism, and exhausting work. Her engagement to Cammy, a Trinidadian surgeon hiding unresolved emotional wounds, strains her sense of identity even further.",
      },
      {
        title: "Part 4: Return to Roots",
        summary:
          "Realizing that neither Western assimilation nor uncritical traditionalism defines her completely, Fina resolves to return to Sierra Leone to reconnect with her community and ensure the cultural path endures safely.",
      },
    ],
  },
  {
    key: "redemption-road",
    category: "literature",
    subCategory: "African Prose",
    title: "Redemption Road",
    author: "Elma Shaw",
    years: "2026 - 2030",
    questionCount: 0,
    synopsis:
      "In post-civil war Monrovia, trauma counselor Bendu Lewis confronts her own buried wartime captivity when ruthless former warlord Commander Cobra (Moses Varney) resurfaces.",
    characters: ["Bendu Marie Lewis", "Commander Cobra (Moses Varney)", "Tenneh", "Granny May"],
    themes: ["War Trauma & Healing", "Justice vs Forgiveness", "Female Resilience", "Atonement & Truth"],
    chapters: [
      {
        title: "Part 1: Peace in Practice",
        summary:
          "In post-war Monrovia, Bendu Marie Lewis runs an NGO called Peace in Practice, counseling traumatized survivors of Liberia's civil war such as Tenneh. Despite helping others heal, Bendu guards a painful secret: the child she conceived and left behind while held captive during the war.",
      },
      {
        title: "Part 2: Commander Cobra Returns",
        summary:
          "Bendu's fragile peace shatters when Moses Varney - the ruthless rebel leader formerly known as Commander Cobra who abducted and abused her - resurfaces openly in Monrovia as a respected businessman.",
      },
      {
        title: "Part 3: Pursuit of Accountability",
        summary:
          "Choosing courage over silence, Bendu risks exposing her hidden trauma to pursue legal prosecution against Varney, drawing strength from memories of her grandmother Granny May and fellow survivors.",
      },
      {
        title: "Part 4: Reckoning & Healing",
        summary:
          "As buried wartime truths come into the open, Bendu confronts the tension between justice and forgiveness, stepping onto a hard-won road toward personal and national redemption.",
      },
    ],
  },
  {
    key: "path-of-lucas",
    category: "literature",
    subCategory: "Non-African Prose",
    title: "Path of Lucas: The Journey He Endured",
    author: "Susanne Bellefeuille",
    years: "2026 - 2030",
    questionCount: 0,
    synopsis:
      "At the bedside of his comatose daughter Lucy, aging Canadian farmer Lucas Clarkson recounts decades of sacrifice, devotion to his wife Isabelle through severe mental illness, and family resilience.",
    characters: ["Lucas Clarkson", "Isabelle Bourgeois (Clarkson)", "Lucy Clarkson", "John & Elizabeth Clarkson"],
    themes: ["Unconditional Love", "Sacrifice & Duty", "Mental Health & Trauma", "Power of Storytelling"],
    chapters: [
      {
        title: "Frame Story: The Hospital Bedside",
        summary:
          "When a devastating car accident leaves his adult daughter Lucy in a deep coma, aging Lucas Clarkson refuses to give up hope. Sitting faithfully beside her hospital bed, he begins recounting the story of his life as a literal lifeline to pull her back to consciousness.",
      },
      {
        title: "Early Years: Isabelle & Career Sacrifice",
        summary:
          "Through flashbacks to 1950s rural Ontario, Lucas falls in love with shy, French-speaking Isabelle Bourgeois, who carries scars of an impoverished, abusive childhood. When his parents John and Elizabeth face bankruptcy, Lucas abandons his dream of becoming a Grade A mechanic to save the family farm.",
      },
      {
        title: "Adversity: Isabelle's Breakdown",
        summary:
          "Years of unhealed childhood trauma erupt into severe psychotic depression for Isabelle. Rejecting doctors' advice to commit her to an asylum, Lucas exhausts his savings and patiently nurses her back to stability using gentle memory exercises and unwavering devotion.",
      },
      {
        title: "Resolution: Awakening",
        summary:
          "The past flashback merges with the hospital room as Lucas's endurance and the power of family storytelling succeed in awakening Lucy from her coma.",
      },
    ],
  },
  {
    key: "lit-poetry-2026",
    category: "literature",
    subCategory: "African & Non-African Poetry",
    title: "2026 - 2030 Prescribed Poems (10 Poems)",
    author: "JAMB Official Anthology",
    years: "2026 - 2030",
    questionCount: 0,
    synopsis:
      "Comprehensive revision guide to all 6 African and 4 Non-African poems prescribed for 2026 - 2030 UTME Literature in English.",
    themes: ["Nostalgia & Authenticity", "Political Oppression", "Beauty & Mortality", "Irony & Satire"],
    chapters: [
      {
        title: "Once Upon a Time (Gabriel Okara - African)",
        summary:
          "Addressed to his young son, the speaker mourns how modern adulthood replaces sincere warmth with mechanical 'portrait smiles' and empty handshakes ('feel at home' / 'come again'). He begs his son to teach him how to laugh genuinely again. Key devices: repetition, contrast, simile, nostalgic tone.",
      },
      {
        title: "Not My Business (Niyi Osundare - African)",
        summary:
          "A biting political satire on silence under military dictatorship: the speaker stays passive while security agents abduct Akanni, Danladi, and Chinwe ('what business of mine is it?'), until the dreaded jeep finally stops at his own gate. Key devices: refrain, rhetorical questions, situational irony.",
      },
      {
        title: "Night (Wole Soyinka - African)",
        summary:
          "Soyinka personifies Night as a commanding, ambivalent force that subdues the speaker's senses like a rising tide. Through vivid dark imagery, the poem explores human vulnerability, awe, and existential dread before unseen cosmic forces. Key devices: personification, metaphor, sensory imagery.",
      },
      {
        title: "New Tongue (Elizabeth L. A. Kamara - African)",
        summary:
          "Kamara examines cultural hybridity and linguistic tension as African speakers adopt inherited colonial languages while striving to preserve ancestral memory and authentic self-expression.",
      },
      {
        title: "Hearty Garlands (S. O. H. Afriyie-Vidza) & The Breast of the Sea (Syl Cheney-Coker)",
        summary:
          "Afriyie-Vidza weaves celebratory imagery of praise and heritage, while Cheney-Coker uses the vast ocean as an extended metaphor for homeland, history, and spiritual endurance across African experience.",
      },
      {
        title: "She Walks in Beauty (Lord Byron - Non-African, Public Domain)",
        summary:
          "Byron celebrates a woman's rare harmony of outward grace and inner innocence, comparing her presence to 'the night of cloudless climes and starry skies.' Key devices: simile, antithesis (light vs dark), alliteration, serene lyrical tone.",
      },
      {
        title: "The Nun's Priest's Tale (Geoffrey Chaucer - Non-African, Public Domain)",
        summary:
          "Chaucer's mock-heroic beast fable follows proud rooster Chanticleer, who ignores Pertelote's scepticism about his prophetic dream and is tricked by flattering fox Sir Russell, only to outwit his captor in turn. Moral: beware flattery and vanity.",
      },
      {
        title: "The Telephone Call (Fleur Adcock) & The Stone (Wilfrid Wilson Gibson)",
        summary:
          "Adcock's 'The Telephone Call' builds dramatic suspense around an unexpected lottery-style phone call testing illusion versus greed, while Gibson's 'The Stone' (Public Domain) captures stunned, wordless grief after a young quarryman's fatal accident.",
      },
    ],
  },
];

interface JambPrescribedTextsProps {
  onBack: () => void;
  onStartDrill: (novelKey: string) => Promise<void>;
  isLaunching?: boolean;
}

export function JambPrescribedTexts({ onBack, onStartDrill, isLaunching = false }: JambPrescribedTextsProps) {
  const [activeCategory, setActiveCategory] = useState<"english" | "literature">("english");
  const filteredTexts = PRESCRIBED_TEXTS.filter((t) => t.category === activeCategory);
  const [selectedKey, setSelectedKey] = useState<string>(PRESCRIBED_TEXTS[0].key);

  const current =
    filteredTexts.find((t) => t.key === selectedKey) || filteredTexts[0] || PRESCRIBED_TEXTS[0];

  const textSizePref =
    typeof window !== "undefined" ? localStorage.getItem("cg_cbt_text_size") || "standard" : "standard";
  const bodySizeClass =
    textSizePref === "xlarge"
      ? "text-base sm:text-lg"
      : textSizePref === "large"
      ? "text-sm sm:text-base"
      : "text-xs sm:text-sm";

  const handleSwitchCategory = (cat: "english" | "literature") => {
    setActiveCategory(cat);
    const first = PRESCRIBED_TEXTS.find((t) => t.category === cat);
    if (first) setSelectedKey(first.key);
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 pb-28 md:pb-12">
      {/* Compact Header & Category Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0"
            aria-label="Back to Lobby"
          >
            <PiArrowLeftBold className="w-4 h-4" />
          </button>
          <h2 className="text-xl lg:text-2xl font-bold text-[#111827]">Prescribed Texts</h2>
        </div>

        <div className="inline-flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleSwitchCategory("english")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeCategory === "english"
                ? "bg-[#2F4EA2] text-white"
                : "text-gray-700 hover:text-[#111827]"
            }`}
          >
            Use of English
          </button>
          <button
            type="button"
            onClick={() => handleSwitchCategory("literature")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeCategory === "literature"
                ? "bg-[#2F4EA2] text-white"
                : "text-gray-700 hover:text-[#111827]"
            }`}
          >
            Literature in English
          </button>
        </div>
      </div>

      {/* Compact Dropdown Selector Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 min-w-0">
          <label htmlFor="prescribed-text-select" className="sr-only">
            Select Prescribed Text
          </label>
          <select
            id="prescribed-text-select"
            value={current.key}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-bold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2] cursor-pointer"
          >
            {filteredTexts.map((book) => (
              <option key={book.key} value={book.key}>
                {book.title} - {book.author} ({book.years})
              </option>
            ))}
          </select>
        </div>

        {current.questionCount > 0 && (
          <button
            type="button"
            disabled={isLaunching}
            onClick={() => onStartDrill(current.key)}
            className="h-11 px-5 rounded-xl bg-[#2F4EA2] hover:bg-blue-900 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors"
          >
            <PiPlayBold className="w-3.5 h-3.5" />
            <span>{isLaunching ? "Loading Drill..." : `Practice ${current.questionCount} Questions`}</span>
          </button>
        )}
      </div>

      {/* Full-Width Reader Pane */}
      <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 space-y-6">
        <div className="space-y-1 pb-5 border-b border-gray-100">
          <div className="flex items-center gap-2 text-xs font-bold text-[#2F4EA2]">
            <PiBookOpenTextBold className="w-4 h-4 shrink-0" />
            <span>
              {current.subCategory ? `${current.subCategory} · ` : ""}
              {current.years}
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#111827]">{current.title}</h3>
          <p className="text-xs text-gray-600 font-medium">By {current.author}</p>
        </div>

        {/* Synopsis */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Synopsis</h4>
          <p className={`${bodySizeClass} text-gray-800 leading-relaxed`}>{current.synopsis}</p>
        </div>

        {/* Key Characters */}
        {current.characters && current.characters.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Key Characters</h4>
            <div className="flex flex-wrap gap-2">
              {current.characters.map((char) => (
                <span
                  key={char}
                  className="px-3 py-1 rounded-lg bg-gray-100 text-gray-800 text-xs font-semibold"
                >
                  {char}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Key Themes */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Core Themes</h4>
          <div className="flex flex-wrap gap-2">
            {current.themes.map((theme) => (
              <span
                key={theme}
                className="px-3 py-1 rounded-lg bg-[#EEF2FC] text-[#2F4EA2] text-xs font-semibold"
              >
                {theme}
              </span>
            ))}
          </div>
        </div>

        {/* Expanded Chapter / Act Breakdown */}
        {current.chapters.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Chapter & Act Breakdown
            </h4>
            <div className="space-y-3.5">
              {current.chapters.map((ch) => (
                <div key={ch.title} className="p-4 sm:p-5 rounded-2xl bg-[#F7F8FA] border border-gray-200/80 space-y-2">
                  <h5 className="text-sm sm:text-base font-bold text-[#111827]">{ch.title}</h5>
                  <p className={`${bodySizeClass} text-gray-700 leading-relaxed`}>{ch.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
