# Selective media approval

Only Superadmin can change these policies or individual approval waivers. Church Admin, Church Media and other uploaders retain their normal workflow permissions.

## Future YouTube sermons

Open **Media → Workflow → Media approval policy**. Leave approval enabled for **All media**, then choose **Waive approval for YouTube sermons**. This applies only to new submissions with content type Video, category Sermon Video and a YouTube URL. Uploaded video files and event highlights keep their usual approval flow.

Choose **Restore approval for YouTube sermons** to require approval on future submissions again. Existing pending or waived content keeps its current status; change it individually if needed. The all-media waiver takes precedence over the selective policy.

## One existing item

Open the item's **View/details** page. Under **Approval for this item**, optionally enter a reason and select **Waive approval for this item**. The item becomes Ready to publish, and the action and reason appear in its workflow history.

Before publication, select **Restore approval for this item** to return it to the stage where approval was waived. Its individual approval requirement takes precedence over the broad policy, and publishing remains blocked until review is completed. A draft returns to Draft and must be submitted. Only the current review stage appears in the normal approval queue.

Already published, scheduled, publishing or archived items cannot be changed through this control. Changing a policy does not remove existing sermons from the website.

## Display a YouTube video in Sermons

Upload or add the YouTube link using **Sermon Video** as the category, then submit. Once approved or waived, open **Media → Publishing**, choose the item, provide the sermon details and publish it to the website. It then appears in the sermon library and can appear among the five newest homepage sermons, ordered by sermon date. Waiving approval never posts to the website or social platforms automatically.

## Deployment

Deploy both frontend and backend. Apply the backend's `SelectiveMediaApproval` migration to `DayspringDbContext`; no Reporting migration is required. Existing rows retain their current workflow status and approval is required by default. No social media secrets are changed.
