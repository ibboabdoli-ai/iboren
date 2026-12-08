type IdentitySession = { user: { id: string } } | null;
type IdentityAuth = {
  onAuthStateChange(callback: (event: string, session: IdentitySession) => void): {
    data: { subscription: { unsubscribe(): void } };
  };
};

// A signed-in account can change in another tab without a SIGNED_OUT event.
// Reset the document on that transition so old data and in-flight responses
// cannot survive into the next account's workspace. Token refresh is unchanged.
export function watchGrowthIdentity(auth: IdentityAuth, resetDocument: () => void) {
  let identity: string | null | undefined;
  const { data } = auth.onAuthStateChange((_event, session) => {
    const next = session?.user.id ?? null;
    const changed = identity !== undefined && identity !== next;
    identity = next;
    if (changed) resetDocument();
  });
  return () => data.subscription.unsubscribe();
}
