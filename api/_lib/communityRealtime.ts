// Hook for a push transport. v1 clients poll, so there is nothing to send.
// With Ably/Pusher this publishes a "there is a new rev" ping only; clients
// still read the data from /api/community/messages, which checks membership.
export async function publishCommunityChange(): Promise<void> {}
