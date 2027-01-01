import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getQuestionById } from "@/lib/data/question";
import { ParamsProps } from "@/types";
import { cleanPost } from "@/lib/post-html";
import Question from "@/components/forms/Question";

const Page = async (props: ParamsProps) => {
  const params = await props.params;
  const { userId } = await auth();
  if (!userId) return null;

  const result = await getQuestionById({ questionId: params.id });
  if (!result) notFound();

  if (userId !== result.author.clerkId) {
    return (
      <p className="base-bold text-light-700">
        You&apos;re not the right person to edit this content
      </p>
    );
  }

  return (
    <>
      <h1 className="h1-bold text-dark100_light900">Edit Question</h1>

      <div className="mt-9">
        <Question
          type="edit"
          questionDetails={JSON.stringify({ title: result.title, tags: result.tags, content: cleanPost(result.content), _id: result._id })}
        />
      </div>
    </>
  );
};

export default Page;
