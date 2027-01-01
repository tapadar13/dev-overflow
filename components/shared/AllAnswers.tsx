import Comments from "@/components/shared/Comments";
import EditAnswer from "../forms/EditAnswer";
import { editSource } from "@/lib/post-body";
import History from "@/components/shared/History";
import Accept from "./Accept";
import { viewerVotes } from "@/lib/data/votes";
import { avatarSource } from "@/lib/images";
import AuthorLink from "@/components/shared/AuthorLink";
import Image from "next/image";
import Filter from "../shared/Filter";
import ParseHTML from "../shared/ParseHTML";

import { formatDate } from "@/lib/utils";
import { AnswerFilters } from "@/constants/filters";
import { getAnswers } from "@/lib/data/answer";
import Votes from "./Votes";
import Pagination from "./Pagination";

interface Props {
  questionId: string;
  isSignedIn: boolean;
  canAccept: boolean;
  viewerId: string;
  totalAnswers: number;
  page?: string | undefined;
  filter?: string | undefined;
}

const AllAnswers = async ({
  questionId,
  viewerId,
  canAccept,
  isSignedIn,
  totalAnswers,
  page,
  filter,
}: Props) => {
  const result = await getAnswers({
    questionId,
    page: page ? +page : 1,
    sortBy: filter,
  });

  const directions = await viewerVotes("answer", result.answers.map((answer) => String(answer._id)), viewerId);

  return (
    <div className="mt-11">
      <div className="flex items-center justify-between">
        <h3 className="primary-text-gradient">{totalAnswers} Answers</h3>

        <Filter filters={AnswerFilters} />
      </div>

      <div>
        {result.answers.map((answer) => (
          <article id={String(answer._id)} key={answer._id} className="light-border border-b py-10">
            <div className="mb-8 flex flex-col-reverse justify-between gap-5 sm:flex-row sm:items-center sm:gap-2">
              <AuthorLink
                clerkId={answer.author.clerkId}
                className="flex flex-1 items-start gap-1 sm:items-center"
              >
                <Image
                  src={avatarSource(answer.author.picture)}
                  alt="user picture"
                  width={18}
                  height={18}
                  className="rounded-full object-cover max-sm:mt-0.5"
                />
                <div className="flex flex-col sm:flex-row sm:items-center">
                  <p className="body-semibold text-dark300_light700">
                    {answer.author.name}
                  </p>

                  <p className="small-regular text-light400_light500 ml-0.5 mt-0.5 line-clamp-1">
                    <span className="max-sm:hidden"> • </span> answered{" "}
                    {formatDate(answer.createdAt)}
                  </p>
                </div>
              </AuthorLink>
              <div className="flex justify-end">
                {canAccept ? <Accept answerId={String(answer._id)} accepted={answer.accepted} />
                  : answer.accepted && <strong className="mr-4 text-green-600">✓ Accepted</strong>}
                <Votes
                  type="Answer"
                  itemId={JSON.stringify(answer._id)}
                  isSignedIn={isSignedIn}
                  upvotes={answer.upvoteCount}
                  hasupVoted={directions.get(String(answer._id)) === 1}
                  downvotes={answer.downvoteCount}
                  hasdownVoted={directions.get(String(answer._id)) === -1}
                />
              </div>
            </div>

            <ParseHTML data={answer.content} />
            {viewerId && String(viewerId) === String(answer.author._id) &&
              <EditAnswer answerId={String(answer._id)} source={editSource(answer)} />}
            <History kind="answer" post={String(answer._id)} />
            <Comments kind="answer" post={String(answer._id)} viewer={viewerId?.toString()} />
          </article>
        ))}
      </div>

      <div className="mt-10 w-full">
        <Pagination
          pageNumber={page ? +page : 1}
          isNext={result.isNextAnswer}
        />
      </div>
    </div>
  );
};

export default AllAnswers;
