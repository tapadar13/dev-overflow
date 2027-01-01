import Share from "@/components/shared/Share";
import { questionUrl } from "@/lib/question-url";
import Follow from "@/components/shared/Follow";
import Comments from "@/components/shared/Comments";
import History from "@/components/shared/History";
import { notFound } from "next/navigation";
import { viewerVotes } from "@/lib/data/votes";
import { avatarSource } from "@/lib/images";
import Image from "next/image";
import AuthorLink from "@/components/shared/AuthorLink";

import { Metric } from "@/components/shared/Generic";
import RenderTag from "@/components/shared/RenderTag";
import ParseHTML from "@/components/shared/ParseHTML";
import { formatNumber, getTimeStamp } from "@/lib/utils";
import { getQuestionById } from "@/lib/data/question";

import { URLProps } from "@/types";
import Answer from "@/components/forms/Answer";
import { auth } from "@clerk/nextjs/server";
import { getUserById } from "@/lib/data/user";
import AllAnswers from "@/components/shared/AllAnswers";
import Votes from "@/components/shared/Votes";
import { ITag } from "@/database/tag.model";

const Page = async (props: URLProps) => {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { userId: clerkId } = await auth();

  let mongoUser;
  if (clerkId) {
    mongoUser = await getUserById({ userId: clerkId });
  }

  const result = await getQuestionById({ questionId: params.id.split("-")[0] });
  if (!result) notFound();

  const directions = await viewerVotes("question", [String(result._id)], mongoUser?._id);

  return (
    <>
      <div className="flex-start w-full flex-col">
        <div className="flex w-full flex-col-reverse justify-between gap-5 sm:flex-row sm:items-center sm:gap-2">
          <AuthorLink
            clerkId={result.author.clerkId}
            className="flex items-center justify-start gap-1"
          >
            <Image
              src={avatarSource(result.author.picture)}
              className="rounded-full"
              width={22}
              height={22}
              alt="profile picture"
            />
            <p className="paragraph-semibold text-dark300_light700">
              {result.author.name}
            </p>
          </AuthorLink>
          <div className="flex justify-end">
            <Votes
              type="Question"
              itemId={JSON.stringify(result._id)}
              isSignedIn={Boolean(clerkId)}
              upvotes={result.upvoteCount}
              hasupVoted={directions.get(String(result._id)) === 1}
              downvotes={result.downvoteCount}
              hasdownVoted={directions.get(String(result._id)) === -1}
              hasSaved={mongoUser?.saved.includes(result._id)}
            />
          </div>
        </div>
        <h2 className="h2-semibold text-dark200_light900 mt-3.5 w-full text-left">
          {result.title}
        </h2>
      </div>
      <div className="mb-8 mt-5 flex flex-wrap gap-4">
        <Metric
          imgUrl="/assets/icons/clock.svg"
          alt="clock icon"
          value={` asked ${getTimeStamp(result.createdAt)}`}
          title=" Votes"
          textStyles="small-regular text-dark400_light700"
        />

        <Metric
          imgUrl="/assets/icons/message.svg"
          alt="message icon"
          value={result.answers.length}
          title=" Answers"
          textStyles="small-medium text-dark400_light700"
        />

        <Metric
          imgUrl="/assets/icons/eye.svg"
          alt="eye icon"
          value={formatNumber(result.views)}
          title=" Views"
          textStyles="small-medium text-dark400_light700"
        />
      </div>
      <ParseHTML data={result.content} />
            <History kind="question" post={String(result._id)} />
            <Comments kind="question" post={String(result._id)} viewer={mongoUser?._id?.toString()} />
      <div className="mt-8 flex flex-wrap gap-2">
        {result.tags.map((tag: ITag) => (
          <RenderTag
            key={tag._id}
            _id={tag._id}
            name={tag.name}
            showCount={false}
          />
        ))}
      </div>

      <div className="flex items-center gap-5">
        <Share path={questionUrl(String(result._id), result.title)} />
        <Follow kind="question" target={String(result._id)}
          following={mongoUser ? result.followers.includes(mongoUser._id) : null} />
      </div>
      <AllAnswers
        canAccept={clerkId === result.author.clerkId}
        questionId={result._id}
        viewerId={mongoUser?._id}
        isSignedIn={Boolean(clerkId)}
        totalAnswers={result.answers.length}
        page={searchParams?.page}
        filter={searchParams?.filter}
      />

      <Answer
        question={result.content}
        questionId={JSON.stringify(result._id)}
        isSignedIn={Boolean(clerkId)}
      />
    </>
  );
};

export default Page;
