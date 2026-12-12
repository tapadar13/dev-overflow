import { auth } from "@clerk/nextjs/server";
import { getUserById } from "@/lib/data/user";
import Profile from "@/components/forms/Profile";

const Page = async () => {
  const { userId } = await auth();
  if (!userId) return null;

  const mongoUser = await getUserById({ userId });

  return (
    <>
      <h1 className="h1-bold text-dark100_light900">Edit Profile</h1>

      <Profile user={JSON.stringify(mongoUser)} />
    </>
  );
};

export default Page;
