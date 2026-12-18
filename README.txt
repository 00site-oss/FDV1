Suspension + Appeal feature for FDV1

How to apply:
1. Replace / merge the files in this zip into your project (paths match the repo structure).
2. Key new/updated files:
   - lib/db.ts          (schema additions for suspended + appeals)
   - lib/suspension.ts  (new)
   - app/api/me/route.ts
   - app/api/offers/[id]/respond/route.ts
   - app/api/offers/[id]/submit/route.ts
   - app/api/offers/[id]/quit/route.ts
   - app/api/appeal/route.ts (new)
   - app/api/admin/appeals/route.ts (new)
   - app/api/admin/appeals/[id]/review/route.ts (new)
   - components/SuspensionBanner.tsx (new)

3. In your home and/or profile page, import and render:
   import SuspensionBanner from "@/components/SuspensionBanner";
   <SuspensionBanner suspended={!!user?.suspended} />

4. (Optional) Add an Appeals tab in the admin page that fetches /api/admin/appeals
   and posts { action: "approve" | "reject" } to /api/admin/appeals/[id]/review.

Behavior:
- After a user submits or quits a quiz, if their completion rate is < 90% and they have at least 5 accepted quizzes, they are auto-suspended.
- Suspended users cannot accept new offers.
- They can submit one pending appeal from the banner.
- Admin approval unsuspends them.
