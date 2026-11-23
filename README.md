# F@milyTree 🌳

> An interactive, collaborative family tree management platform with hierarchical ELK.js layout, multi-generation visualization, and relationship management.

---

## 🌟 Complete Five-Phase Implementation

### Phase 1: Core Tree Visualization & Benchmark Dataset
- **Hierarchical Pedigree Layout (ELK.js):** Compound layered graph layout that eliminates node crossovers and tangles.
- **Family Union Pattern:** Spouses connect to an interactive **Family Union Node** (ring/diamond badge). Children branch directly from the union.
- **Complex Relationships Tested:**
  - Remarriage & multiple partners (Suresh + Sunita [divorced] and Suresh + Anita [active]).
  - Single parent families (Kavita $\rightarrow$ Rahul).
  - Adoptive relationships with dashed relationship edges (Vikram & Meera $\rightarrow$ Arjun).
  - Partial & approximate historical dates (*"c. 1925 – 1998"*).
- **Dual Layout Modes:** Instant switching between **Vertical (Top-to-Bottom)** and **Horizontal (Left-to-Right)** charts.

### Phase 2: User Experience, Branch Management & Data Protection
- **Subtle Generation Background Bands:** Alternating zebra stripes on the canvas labeling *Generation I (Founders)* through *Generation IV*.
- **Branch Collapsing & Expanding:** Interactive `(+) / (-)` pills on unions and parents to fold large family branches; layout dynamically recalculates.
- **On-Card Quick-Add Buttons:** Hovering over any card reveals direct `+ Parent`, `+ Partner`, and `+ Child` actions.
- **Edit Member Profile Modal:** Edit names, avatar presets, living status, birth/death dates, occupation, and biography.
- **Soft Deletion & Archive Trash:** Safe soft delete to protect historical family data, with a dedicated Archive Drawer for instant restores.
- **Living Member Privacy Mode:** Toggle between Editor (full details) and Viewer (protects living individuals' PII).
- **Dynasty Analytics & Statistics:** Detailed family demographic breakdown (living vs. deceased, gender ratio, generation distribution, oldest ancestor).
- **`Cmd + K` Spotlight Search:** Real-time search by name, generation, or occupation with smooth animated camera centering.
- **Profile Claiming ("This is Me"):** Verified account badge linked to logged-in user profile (Kian Varma).

### Phase 3: Backend, Database & Data Integrity
- **MongoDB Atlas Schemas:** 8 Mongoose models (`User`, `Family`, `FamilyMember`, `FamilyUnion`, `Relationship`, `FamilyMembership`, `Invitation`, `ActivityLog`).
- **Graph Data Integrity & Cycle Detection:** DFS reachability algorithm in `cycleValidator.js` preventing circular ancestry loops before inserting parent-child edges (verified with unit tests).
- **Authentication & Security:** Short-lived JWT access tokens + HTTP-only, secure, SameSite refresh-token cookies with rotation.
- **Granular Authorization Middleware:** Role-based access control (`owner`, `editor`, `viewer`) per family tree.
- **REST APIs:** Full endpoints for complete tree generation (`/api/families/:id/tree`), member CRUD, unions, relationships, and activity history.
- **Benchmark Seed Script:** `server/utils/seedData.js` seeding the 4-generation dynasty with credentials `bhanu@example.com` / `password123`.

### Phase 4: Collaboration, Invitations & Access Control
- **Cryptographic Invitations ([InviteModal.jsx](file:///Users/bhanu/CODING/Project/TEST/Family%20Tree/client/src/components/collaboration/InviteModal.jsx)):** Send email invitations with role selection (`Editor` vs `Viewer`), optional pre-linked card claiming, one-click shareable link copy, and revocation management.
- **Team & Collaborators Management ([CollaboratorsModal.jsx](file:///Users/bhanu/CODING/Project/TEST/Family%20Tree/client/src/components/collaboration/CollaboratorsModal.jsx)):** View active tree members, assign/promote roles (`Owner`, `Editor`, `Viewer`), and remove collaborators.
- **Real-Time Activity Audit Trail ([ActivityDrawer.jsx](file:///Users/bhanu/CODING/Project/TEST/Family%20Tree/client/src/components/collaboration/ActivityDrawer.jsx)):** Sliding chronological timeline logging actions (member creation, bio updates, archiving, restores, relationship creations, profile claims, invites) with actor avatars and relative timestamps.

### Phase 5: Production Readiness, Export & Deployment
- **High-Resolution Canvas Export ([ExportModal.jsx](file:///Users/bhanu/CODING/Project/TEST/Family%20Tree/client/src/components/tree/ExportModal.jsx)):** Export the entire family tree canvas as **Print-Quality 300 DPI PNG (3x scale)**, **Standard Web PNG (2x scale)**, or **SVG Vector Graphic**.
- **Cloudinary Image Uploads:** Multi-part profile image upload pipeline with face-centered square cropping transformations.
- **Deployment Configurations:**
  - `client/vercel.json`: Single Page Application (SPA) rewrites and immutable asset caching for Vercel.
  - `render.yaml`: Web service deployment blueprint with health checks and environment secrets for Render.

---

## 📂 Project Structure

```
FAMILYTREE/
├── client/                     # Interactive React + Vite Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── tree/          # Canvas, TreeControls, GenerationBands, QuickAddModal, ArchiveDrawer, StatsModal, ExportModal
│   │   │   ├── members/       # MemberCardNode, ProfileDrawer, EditMemberModal
│   │   │   ├── unions/        # UnionNode, UnionDetailsModal
│   │   │   └── collaboration/ # InviteModal, CollaboratorsModal, ActivityDrawer
│   │   ├── data/
│   │   │   └── mockFamilyData.js # 4-generation benchmark dataset
│   │   ├── services/
│   │   │   └── api.js         # API client with token refresh & cookie support
│   │   ├── utils/
│   │   │   ├── layoutEngine.js   # ELK.js layout engine with collapsing & soft-delete support
│   │   │   ├── exportTree.js     # html-to-image PNG & SVG exporter
│   │   │   └── utils.js          # Partial date formatter & lifespan helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── vercel.json            # Vercel deployment config
├── server/                     # Node.js + Express + MongoDB Backend
│   ├── config/
│   │   ├── db.js              # Mongoose connection
│   │   └── cloudinary.js      # Cloudinary upload configuration
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── familyController.js
│   │   ├── memberController.js
│   │   ├── unionController.js
│   │   ├── relationshipController.js
│   │   ├── activityController.js
│   │   └── invitationController.js
│   ├── middleware/
│   │   ├── auth.js            # JWT verification
│   │   ├── checkRole.js       # Family role enforcement (owner/editor/viewer)
│   │   └── errorHandler.js
│   ├── models/                # 8 Mongoose models
│   ├── routes/                # Express API routes (auth, family, member, union, relationship, activity, invitation, upload)
│   ├── utils/
│   │   └── seedData.js        # Benchmark database seeder
│   ├── validators/
│   │   ├── cycleValidator.js  # DFS circular ancestry prevention
│   │   └── cycleValidator.test.js
│   ├── server.js              # Express app entrypoint (with auto-fallback)
│   └── package.json
├── render.yaml                 # Render backend deployment config
├── .gitignore
└── README.md
```

---

## 🚀 Running Locally

### 1. Start the API Server
```bash
cd server
npm run dev
```
The API server runs on `http://localhost:5001` (with automatic port escalation if occupied).

### 2. Start the Frontend Client
```bash
cd client
npm run dev
```
The React frontend runs on `http://localhost:3000`.
