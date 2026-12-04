# Manual skill moderation

There is no admin UI yet. A project administrator must approve or reject skill listings in the Firebase Console. The Firestore Console uses project-level access and can perform this moderation even though the client rules do not allow students to change `moderationStatus`.

1. Sign in to the [Firebase Console](https://console.firebase.google.com/) and select the existing CampusConnect Firebase project.
2. Open **Firestore Database** and select the **Data** tab.
3. Open the `skills` collection and choose the skill document to review.
4. Check its `title`, `description`, `category`, and `ownerUid` fields. Confirm that `moderationStatus` is currently the string `pending`.
5. Edit only `moderationStatus` and set its string value to `approved` or `rejected`, then save the document.
6. Confirm the saved value in the document. Approved listings become readable to verified students and appear with the owner's published profile. Rejected listings remain visible only to their owner and admins.

Do not change `ownerUid`, `createdAt`, or other fields as part of moderation. Students cannot approve their own listings through the app; Firestore rules restrict client updates to editable fields on pending listings.
