export type ChessStudyCategory = 'openings' | 'middlegames' | 'endgames' | 'games';

export interface ChessStudyItem {
  id: string;
  category: ChessStudyCategory;
  titleEn: string;
  titleAr: string;
  eco?: string;
  pgn?: string;
  fen: string;
  notesEn: string;
  notesAr: string;
}

export const CHESS_STUDY_LIBRARY: ChessStudyItem[] = [
  // Openings
  {
    id: 'op_italian',
    category: 'openings',
    eco: 'C50',
    titleEn: 'Italian Game — Giuoco Piano',
    titleAr: 'الافتتاح الإيطالي — جوكو بيانو',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R b KQkq - 0 5',
    notesEn: 'Classical development targeting f7, preparing d4 or Nbd2–f1–g3.',
    notesAr: 'انتشار كلاسيكي يستهدف المربع f7 مع التحضير لـ d4 أو مناورة الحصان.',
  },
  {
    id: 'op_sicilian_najdorf',
    category: 'openings',
    eco: 'B90',
    titleEn: 'Sicilian Defense — Najdorf Variation',
    titleAr: 'الدفاع الصقلي — تفريع ناجدورف',
    pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
    fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
    notesEn: 'Dynamic asymmetrical battleground; 5...a6 prevents Bb5 and prepares ...e5 or ...b5.',
    notesAr: 'دفاع ديناميكي غير متماثل؛ النقلة a6 تمنع Bb5 وتجهز لـ e5 أو b5.',
  },
  {
    id: 'op_qgd',
    category: 'openings',
    eco: 'D37',
    titleEn: 'Queen’s Gambit Declined',
    titleAr: 'مناورة الوزير المرفوضة',
    pgn: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O',
    fen: 'rnbq1rk1/ppp1bppp/4pn2/3p2B1/2PP4/2N1P3/PP3PPP/R2QKBNR w KQ - 3 6',
    notesEn: 'Solid central tension on d5; White often aims for a queenside minority attack.',
    notesAr: 'توتر متين في الوسط على d5؛ يهدف الأبيض غالبًا لهجوم الأقلية في جناح الوزير.',
  },
  {
    id: 'op_kings_indian',
    category: 'openings',
    eco: 'E60',
    titleEn: 'King’s Indian Defense — Classical',
    titleAr: 'الدفاع الهندي الملكي — الكلاسيكي',
    pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5',
    fen: 'rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQK2R w KQ - 0 7',
    notesEn: 'Black counterattacks the kingside with ...f5 while White pushes c5 on the queenside.',
    notesAr: 'يهجم الأسود على جناح الملك بـ f5 بينما يتقدم الأبيض في جناح الوزير بـ c5.',
  },
  {
    id: 'op_caro_kann',
    category: 'openings',
    eco: 'B12',
    titleEn: 'Caro-Kann Defense — Advance',
    titleAr: 'دفاع كارو كان — التقدم',
    pgn: '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6',
    fen: 'rn1qkbnr/pp3ppp/2p1p3/3pPb2/3P4/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5',
    notesEn: 'Black develops the light-squared bishop outside the pawn chain before playing ...e6.',
    notesAr: 'ينشر الأسود الفيل الأبيض خارج سلسلة البيادق قبل لعب e6.',
  },
  // Middlegames
  {
    id: 'mg_iqp',
    category: 'middlegames',
    titleEn: 'Isolated Queen’s Pawn (IQP) Structure',
    titleAr: 'هيكل بيدق الوزير المعزول (IQP)',
    fen: 'r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 10',
    notesEn: 'White enjoys active piece play and the e5 outpost; Black aims to blockade d5 and trade pieces.',
    notesAr: 'يتمتع الأبيض بنشاط القطع والمربع e5؛ ويسعى الأسود لحصار d5 وتبادل القطع.',
  },
  {
    id: 'mg_greek_gift',
    category: 'middlegames',
    titleEn: 'Greek Gift Sacrifice (Bxh7+)',
    titleAr: 'تضحية الهدية اليونانية (Bxh7+)',
    fen: 'r1bq1rk1/pppn1ppp/4pn2/3p4/1b1P4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 8',
    notesEn: 'Classic attacking motif: Bxh7+ Kxh7 Ng5+ followed by Qh5.',
    notesAr: 'نمط هجومي كلاسيكي: Bxh7+ ثم Ng5+ وتدخل الوزير إلى h5.',
  },
  {
    id: 'mg_minority_attack',
    category: 'middlegames',
    titleEn: 'Carlsbad Structure — Minority Attack',
    titleAr: 'هيكل كارلسباد — هجوم الأقلية',
    fen: 'r2q1rk1/pp1nbppp/2p1pn2/3p4/2PP4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 9',
    notesEn: 'White advances b4–b5 to create a backward c6 pawn or weak dark squares.',
    notesAr: 'يتقدم الأبيض بـ b4–b5 لخلق بيدق متأخر على c6 أو إضعاف المربعات.',
  },
  // Endgames
  {
    id: 'eg_lucena',
    category: 'endgames',
    titleEn: 'Lucena Position — Building the Bridge',
    titleAr: 'وضعية لوسينا — بناء الجسر',
    fen: '1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1',
    notesEn: 'Winning technique: 1.Re4! (4th rank) to shield the king from rook checks.',
    notesAr: 'تقنية الفوز: 1.Re4! لحماية الملك من كشّات الرخ عند خروجه.',
  },
  {
    id: 'eg_philidor',
    category: 'endgames',
    titleEn: 'Philidor Position — 3rd Rank Defense',
    titleAr: 'وضعية فيليدور — الدفاع من الصف الثالث',
    fen: '4k3/8/4P3/4K3/8/8/r7/5R2 b - - 0 1',
    notesEn: 'Black holds the draw by keeping the rook on the 6th/3rd rank until the pawn advances, then checking from behind.',
    notesAr: 'يتعادل الأسود بإبقاء الرخ على الصف السادس/الثالث حتى يتقدم البيدق ثم الكش من الخلف.',
  },
  {
    id: 'eg_opposition',
    category: 'endgames',
    titleEn: 'King & Pawn — Direct Opposition',
    titleAr: 'ملك وبيدق — التقابل المباشر',
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    notesEn: 'White wins with 1.Kd6! or 1.Kf6! — whoever does NOT have to move in opposition holds the advantage.',
    notesAr: 'يفوز الأبيض بـ 1.Kd6! أو 1.Kf6! — من ليس عليه الدور في التقابل يمتلك الأفضلية.',
  },
  {
    id: 'eg_vancura',
    category: 'endgames',
    titleEn: 'Vancura Defense — Side Checks',
    titleAr: 'دفاع فانكورا — الكش الجانبي',
    fen: 'R7/P4k2/8/8/8/8/r7/4K3 b - - 0 1',
    notesEn: 'Rook attacks the a-pawn laterally from the f-file while checking the king from the side.',
    notesAr: 'يهاجم الرخ بيدق العمود a جانبيًا مع كش الملك من الجانب لتحقيق التعادل.',
  },
  // Classic Master Games
  {
    id: 'gm_opera_1858',
    category: 'games',
    titleEn: 'Morphy vs. Allies (Paris, 1858)',
    titleAr: 'مورفي ضد الحلفاء (باريس، 1858)',
    pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#',
    fen: '1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17',
    notesEn: 'The Opera Game: rapid development and back-rank deflection.',
    notesAr: 'مباراة الأوبرا الشهيرة: سرعة الانتشار وتضحية الإبعاد.',
  },
  {
    id: 'gm_immortal_1851',
    category: 'games',
    titleEn: 'Anderssen vs. Kieseritzky (London, 1851)',
    titleAr: 'أندرسن ضد كيسيريتسكي (لندن، 1851)',
    pgn: '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7#',
    fen: 'r1bk3r/p2pBpNp/n4n2/1p1NP2P/6P1/3P4/P1P1K3/q7 b - - 1 23',
    notesEn: 'The Immortal Game: sacrificing both rooks and the queen for a minor-piece checkmate.',
    notesAr: 'المباراة الخالدة: التضحية بالرخين والوزير لتحقيق كش مات بالقطع الخفيفة.',
  },
  {
    id: 'gm_kasparov_1999',
    category: 'games',
    titleEn: 'Kasparov vs. Topalov (Wijk aan Zee, 1999)',
    titleAr: 'كاسباروف ضد توبالوف (1999)',
    pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8',
    fen: '7Q/3r1p1p/6p1/8/2p5/5PP1/7P/1K1k4 b - - 0 39',
    notesEn: 'Kasparov’s Immortal: 24.Rxd4! initiates a 15-move king hunt across the entire board.',
    notesAr: 'مباراة كاسباروف الخالدة: التضحية 24.Rxd4! تبدأ مطاردة مذهلة للملك.',
  },
];
