"""The state each of our pieces is filed under, for shopping by state (asked for by the owner, 23 December 2026).

It is the state its craft is known for: Bidri is Karnataka's, Banarasi brocade Uttar Pradesh's. It doesn't say
that a piece was made there, which only its maker can confirm, so the shop writes "Crafts of Karnataka". The
owner changes any of them in Admin > States or in Inventory, and theirs always wins."""

CRAFTS = {
    "Andhra Pradesh": "T39",  # Kalamkari
    "Assam": "T41",  # Muga
    "Bihar": "S05 T20 T21 T22 T23 T65 T73 F02",  # Bhagalpur's tussar and linen
    "Gujarat": "S04 S13 T29 T32 T33 T36 T38 T44 T47 T57 T61 T68 T71 H01 J01 J02 J10 N13 N28 N35 F09 F10",  # Ajrakh, Bandhani, Patola, Mashru, Kutch mirror work; Surat's prints
    "Karnataka": "S01 T30 T31 T46 T72 H29 N03 N05 N07 N08 N09 N10 N11 N18 N19 N20 N21 N22",  # Mysore silk, Bidri, Channapatna, Kinhal, agarbathi
    "Kerala": "H26 N12",  # Carved elephants, the urli
    "Madhya Pradesh": "S12 T34 T62 T69",  # Maheshwari, Chanderi
    "Maharashtra": "T42",  # Paithani
    "Punjab": "H09",  # Amritsar's chess sets
    "Rajasthan": "S02 S03 S09 S10 T01 T48 T50 T51 T59 T63 T64 H03 H06 H08 H10 H12 H14 H16 H18 H21 H22 H24 H25 H28 J04 J06 J07 "
                 "N23 N24 N25 N26 N27 N29 N30 N32 N33 N34 N36 N37 N38 N39 N41 N45 N46 N47 GODAWAN F03 F05 F06 F08 F11 F12 F13",  # Block prints, Kota, blue pottery, Meenakari, marble, leather
    "Tamil Nadu": "S08 T02 T03 T04 T05 T06 T07 T08 T09 T10 T11 T12 T13 T37 T49 T52 T53 T54 T55 T56 T58 T66 H04 H20 F07",  # Kanjeevaram, pavadai, Kamakshi lamps
    "Telangana": "T26 T27 T70 J09 N40",  # Ikat, Gadwal, Banjara work
    "Uttar Pradesh": "S07 S11 T14 T15 T16 T17 T18 T19 T24 T25 T35 T40 T43 T60 T67 H02 H05 H07 H11 H13 H15 H17 H19 H23 H27 H30 J03 J05 J08 "
                     "N01 N02 N04 N06 N14 N15 N16 N17 N31 N44 F01 F04 F14",  # Banarasi, Moradabad brass, Saharanpur wood, Khurja ceramics, Kannauj attar
    "West Bengal": "S06 T28 T45 N42 N43 F15",  # Jamdani, printed silk, Shantiniketan leather
}
STATE_OF = {code: state for state, codes in CRAFTS.items() for code in codes.split()}
