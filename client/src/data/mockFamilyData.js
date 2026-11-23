export const INITIAL_FAMILY_DATA = {
  familyInfo: {
    id: "fam_varma_001",
    familyName: "Varma Dynasty",
    description: "Four generations of heritage, branching through historic roots and modern branches.",
    defaultLayout: "vertical", // "vertical" | "horizontal"
  },
  currentUserId: "user_bhanu_001",

  // -------------------------------------------------------------
  // FAMILY MEMBERS
  // -------------------------------------------------------------
  members: [
    // === GENERATION 1 (Great-Grandparents) ===
    {
      id: "mem_g1_ramesh",
      firstName: "Ramesh",
      lastName: "Varma",
      gender: "male",
      isAlive: false,
      dateOfBirth: { year: 1925, month: null, day: null, isApproximated: true }, // Circa 1925
      dateOfDeath: { year: 1998, month: 11, day: 14, isApproximated: false },
      generation: 1,
      occupation: "Textile Merchant & Landowner",
      location: "Varanasi, India",
      bio: "Founding patriarch of the modern Varma textile trade. Known for philanthropic contributions to local schools and historic manuscript preservation.",
      profileImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g1_sita",
      firstName: "Sita",
      lastName: "Devi",
      gender: "female",
      isAlive: false,
      dateOfBirth: { year: 1928, month: 4, day: 10, isApproximated: false },
      dateOfDeath: { year: 2005, month: 8, day: 22, isApproximated: false },
      generation: 1,
      occupation: "Classical Vocalist & Homemaker",
      location: "Varanasi, India",
      bio: "Matriarch celebrated for her dedication to Hindustani classical music and community kitchen initiatives.",
      profileImage: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },

    // === GENERATION 2 (Grandparents & Single Parent) ===
    {
      id: "mem_g2_suresh",
      firstName: "Suresh",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1950, month: 7, day: 15, isApproximated: false },
      dateOfDeath: null,
      generation: 2,
      occupation: "Senior Civil Engineer (Retired)",
      location: "New Delhi, India",
      bio: "Served 35 years in railway infrastructure development. Passionate chess player and family genealogist.",
      profileImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g2_sunita",
      firstName: "Sunita",
      lastName: "Rao",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1952, month: 2, day: 18, isApproximated: false },
      dateOfDeath: null,
      generation: 2,
      occupation: "Professor of Literature (Retired)",
      location: "Bengaluru, India",
      bio: "Author of three critically acclaimed anthologies on post-colonial folklore. First spouse of Suresh.",
      profileImage: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g2_anita",
      firstName: "Anita",
      lastName: "Sharma",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1958, month: 10, day: 5, isApproximated: false },
      dateOfDeath: null,
      generation: 2,
      occupation: "Botanist & Landscape Designer",
      location: "New Delhi, India",
      bio: "Renowned horticulturist. Second spouse of Suresh; married in 1982 in a serene ceremony in Shimla.",
      profileImage: "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g2_kavita",
      firstName: "Kavita",
      lastName: "Varma",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1955, month: 12, day: 3, isApproximated: false },
      dateOfDeath: null,
      generation: 2,
      occupation: "Investigative Journalist",
      location: "Mumbai, India",
      bio: "Trailblazing independent journalist. Proud single mother who raised Rahul while reporting across South Asia.",
      profileImage: "https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },

    // === GENERATION 3 (Parents & Uncles/Aunts) ===
    {
      id: "mem_g3_priya",
      firstName: "Priya",
      lastName: "Varma-Nair",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1975, month: 6, day: 20, isApproximated: false },
      dateOfDeath: null,
      generation: 3,
      occupation: "Cardiologist",
      location: "London, UK",
      bio: "Chief of Cardiology at St. Jude's. Daughter of Suresh & Sunita. Pioneer in robotic non-invasive surgery.",
      profileImage: "https://images.unsplash.com/photo-1594824813628-9842c67d3077?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g3_rajesh",
      firstName: "Rajesh",
      lastName: "Nair",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1973, month: 3, day: 12, isApproximated: false },
      dateOfDeath: null,
      generation: 3,
      occupation: "Fintech Architect",
      location: "London, UK",
      bio: "Passionate about decentralized systems, open-source security, and high-altitude trekking.",
      profileImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g3_vikram",
      firstName: "Vikram",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1983, month: 9, day: 8, isApproximated: false },
      dateOfDeath: null,
      generation: 3,
      occupation: "Software Engineering Director",
      location: "San Francisco, USA",
      bio: "Son of Suresh & Anita. Leads AI infrastructure teams. Enjoys marathon running and vintage horology.",
      profileImage: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g3_meera",
      firstName: "Meera",
      lastName: "Patel",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1985, month: 5, day: 19, isApproximated: false },
      dateOfDeath: null,
      generation: 3,
      occupation: "Architect & Urban Planner",
      location: "San Francisco, USA",
      bio: "Award-winning sustainable architect focusing on carbon-neutral public spaces. Spouse of Vikram.",
      profileImage: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g3_rahul",
      firstName: "Rahul",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1980, month: 11, day: 29, isApproximated: false },
      dateOfDeath: null,
      generation: 3,
      occupation: "Documentary Filmmaker",
      location: "Berlin, Germany",
      bio: "Son of Kavita Varma. Winner of European Documentary Guild award for environmental storytelling.",
      profileImage: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },

    // === GENERATION 4 (Children, Adoption, Claimed Profile, Living) ===
    {
      id: "mem_g4_maya",
      firstName: "Maya",
      lastName: "Nair",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 2005, month: 8, day: 14, isApproximated: false },
      dateOfDeath: null,
      generation: 4,
      occupation: "Biomedical Sciences Student",
      location: "Oxford, UK",
      bio: "Daughter of Priya & Rajesh. Collegiate tennis champion and aspiring neuroscientist.",
      profileImage: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g4_arjun",
      firstName: "Arjun",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 2014, month: 1, day: 25, isApproximated: false },
      dateOfDeath: null,
      generation: 4,
      occupation: "Middle School Student",
      location: "San Francisco, USA",
      bio: "Welcomed into Vikram & Meera's family through adoption in 2015. Passionate about robotics and junior soccer.",
      profileImage: "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g4_aanya",
      firstName: "Aanya",
      lastName: "Varma",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 2016, month: 6, day: 10, isApproximated: false },
      dateOfDeath: null,
      generation: 4,
      occupation: "Elementary School Student",
      location: "San Francisco, USA",
      bio: "Daughter of Vikram & Meera. Loves painting, ballet, and astronomy.",
      profileImage: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=300&q=80",
      userId: null,
    },
    {
      id: "mem_g4_kian",
      firstName: "Kian",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 2022, month: 10, day: 4, isApproximated: false },
      dateOfDeath: null,
      generation: 4,
      occupation: "Toddler",
      location: "San Francisco, USA",
      bio: "The youngest family member. Profile verified and claimed by user Bhanu.",
      profileImage: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=300&q=80",
      userId: "user_bhanu_001", // Claimed profile!
    },
  ],

  // -------------------------------------------------------------
  // FAMILY UNIONS (Couples & Marriages)
  // -------------------------------------------------------------
  unions: [
    // Union 1: Ramesh + Sita (Gen 1)
    {
      id: "union_g1_ramesh_sita",
      partner1Id: "mem_g1_ramesh",
      partner2Id: "mem_g1_sita",
      status: "married",
      marriageDate: { year: 1946, month: 5, day: 2, isApproximated: false },
      divorceDate: null,
      notes: "Golden anniversary celebrated in 1996 with all children and grandchildren.",
    },

    // Union 2: Suresh + Sunita (Gen 2 - DIVORCED)
    {
      id: "union_g2_suresh_sunita",
      partner1Id: "mem_g2_suresh",
      partner2Id: "mem_g2_sunita",
      status: "divorced",
      marriageDate: { year: 1974, month: 1, day: 18, isApproximated: false },
      divorceDate: { year: 1979, month: 11, day: 4, isApproximated: false },
      notes: "Amicably dissolved in 1979; continued joint co-parenting of Priya.",
    },

    // Union 3: Suresh + Anita (Gen 2 - ACTIVE REMARRIAGE)
    {
      id: "union_g2_suresh_anita",
      partner1Id: "mem_g2_suresh",
      partner2Id: "mem_g2_anita",
      status: "married",
      marriageDate: { year: 1982, month: 4, day: 22, isApproximated: false },
      divorceDate: null,
      notes: "Married in Shimla. Over 40 years of shared gardening and travel adventures.",
    },

    // Union 4: Priya + Rajesh (Gen 3)
    {
      id: "union_g3_priya_rajesh",
      partner1Id: "mem_g3_priya",
      partner2Id: "mem_g3_rajesh",
      status: "married",
      marriageDate: { year: 2003, month: 12, day: 15, isApproximated: false },
      divorceDate: null,
      notes: "Met during fellowship studies at King's College London.",
    },

    // Union 5: Vikram + Meera (Gen 3)
    {
      id: "union_g3_vikram_meera",
      partner1Id: "mem_g3_vikram",
      partner2Id: "mem_g3_meera",
      status: "married",
      marriageDate: { year: 2012, month: 11, day: 10, isApproximated: false },
      divorceDate: null,
      notes: "Celebrated in Udaipur with friends and family from five continents.",
    },
  ],

  // -------------------------------------------------------------
  // RELATIONSHIPS (Parent/Union -> Child links)
  // -------------------------------------------------------------
  relationships: [
    // Gen 1 -> Gen 2 (From Ramesh+Sita Union)
    {
      id: "rel_u1_suresh",
      unionId: "union_g1_ramesh_sita",
      childId: "mem_g2_suresh",
      relationshipType: "biological",
    },
    {
      id: "rel_u1_kavita",
      unionId: "union_g1_ramesh_sita",
      childId: "mem_g2_kavita",
      relationshipType: "biological",
    },

    // Gen 2 -> Gen 3:
    // Suresh + Sunita (Union 2) -> Priya
    {
      id: "rel_u2_priya",
      unionId: "union_g2_suresh_sunita",
      childId: "mem_g3_priya",
      relationshipType: "biological",
    },
    // Suresh + Anita (Union 3) -> Vikram
    {
      id: "rel_u3_vikram",
      unionId: "union_g2_suresh_anita",
      childId: "mem_g3_vikram",
      relationshipType: "biological",
    },
    // Single Parent: Kavita -> Rahul (Direct parent link, no unionId!)
    {
      id: "rel_single_kavita_rahul",
      singleParentId: "mem_g2_kavita",
      childId: "mem_g3_rahul",
      relationshipType: "biological",
    },

    // Gen 3 -> Gen 4:
    // Priya + Rajesh (Union 4) -> Maya
    {
      id: "rel_u4_maya",
      unionId: "union_g3_priya_rajesh",
      childId: "mem_g4_maya",
      relationshipType: "biological",
    },
    // Vikram + Meera (Union 5) -> Arjun (ADOPTED!)
    {
      id: "rel_u5_arjun",
      unionId: "union_g3_vikram_meera",
      childId: "mem_g4_arjun",
      relationshipType: "adoptive",
    },
    // Vikram + Meera (Union 5) -> Aanya
    {
      id: "rel_u5_aanya",
      unionId: "union_g3_vikram_meera",
      childId: "mem_g4_aanya",
      relationshipType: "biological",
    },
    // Vikram + Meera (Union 5) -> Kian
    {
      id: "rel_u5_kian",
      unionId: "union_g3_vikram_meera",
      childId: "mem_g4_kian",
      relationshipType: "biological",
    },
  ],
};
