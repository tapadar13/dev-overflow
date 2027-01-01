import { tagDescription } from "@/lib/tags";
import Follow from "@/components/shared/Follow";
import { auth } from "@clerk/nextjs/server";
import { getUserById } from "@/lib/data/user";
import Filter from "@/components/shared/Filter";
import NoResult from "@/components/shared/NoResult";
import Pagination from "@/components/shared/Pagination";
import LocalSearchbar from "@/components/shared/search/LocalSearchbar";
import { TagFilters } from "@/constants/filters";
import { getAllTags } from "@/lib/data/tag";
import { SearchParamsProps } from "@/types";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tags | Dev Overflow",
};

const Page = async (props: SearchParamsProps) => {
  const { userId } = await auth();
  const viewer = userId ? await getUserById({ userId }) : null;
  const searchParams = await props.searchParams;
  const result = await getAllTags({
    searchQuery: searchParams.q,
    filter: searchParams.filter,
    page: searchParams.page ? +searchParams.page : 1,
  });

  return (
    <>
      <h1 className="h1-bold text-dark100_light900">All Tags</h1>

      <div className="mt-11 flex justify-between gap-5 max-sm:flex-col sm:items-center">
        <LocalSearchbar
          route="/tags"
          iconPosition="left"
          imgSrc="/assets/icons/search.svg"
          placeholder="Search for tags"
          otherClasses="flex-1"
        />
        <Filter
          filters={TagFilters}
          otherClasses="min-h-[56px] sm:min-w-[170px]"
        />
      </div>

      <section className="mt-12 flex flex-wrap gap-4">
        {result.tags.length > 0 ? (
          result.tags.map((tag) => (
            <article key={String(tag._id)} className="background-light900_dark200 light-border text-dark400_light700 flex w-full flex-col rounded-xl border p-6 sm:w-[260px]">
              <Link href={`/tags/${tag._id}`} className="paragraph-semibold text-dark300_light900">{tag.name}</Link>
              <p className="my-3 flex-1 text-sm">{tag.description || tagDescription(tag.name) || `Questions about using and troubleshooting ${tag.name}.`}</p>
              <div className="flex items-center justify-between text-sm">
                <span>{tag.questions.length} {tag.questions.length === 1 ? "question" : "questions"}</span>
                <Follow kind="tag" target={String(tag._id)}
                  following={viewer ? (tag.followers ?? []).some((id: unknown) => String(id) === String(viewer._id)) : null} />
              </div>
            </article>
          ))
        ) : (
          <NoResult
            title="No Tags Found"
            description="It looks like there are no tags found."
            link="/ask-question"
            linkTitle="Ask a question"
          />
        )}
      </section>

      <div className="mt-10">
        <Pagination
          pageNumber={searchParams?.page ? +searchParams.page : 1}
          isNext={result.isNext}
        />
      </div>
    </>
  );
};

export default Page;
