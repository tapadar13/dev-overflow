import QuestionCard from "../cards/QuestionCard";

import { SearchParamsProps } from "@/types";
import { getUserQuestions } from "@/lib/data/user";
import Pagination from "./Pagination";

export interface Props {
  searchParams: Awaited<SearchParamsProps["searchParams"]>;
  userId: string;
  clerkId?: string | null;
}

const QuestionsTab = async ({ searchParams, userId, clerkId }: Props) => {
  const result = await getUserQuestions({
    userId,
    page: searchParams.page ? +searchParams.page : 1,
  });

  return (
    <>
      {result.questions.map((item) => (
        <QuestionCard
          key={item._id}
          clerkId={clerkId}
          _id={item._id}
          title={item.title}
          tags={item.tags}
          author={item.author}
          upvotes={item.upvoteCount - item.downvoteCount}
          views={item.views}
          accepted={Boolean(item.acceptedAnswer)} answers={item.answers}
          createdAt={item.createdAt}
        />
      ))}

      <div className="mt-10">
        <Pagination
          pageNumber={searchParams?.page ? +searchParams.page : 1}
          isNext={result.isNextQuestions}
        />
      </div>
    </>
  );
};

export default QuestionsTab;
