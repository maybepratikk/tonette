import { OutsideLink as To } from "@/components/page/outside-link";
import { LinkPreviews } from "@/components/previews/link-previews";
import { Entry } from "@/components/page/text";
import { TextPage } from "@/components/page/text-page";
import { pageMetadata } from "@/lib/site/page-metadata";
import { author, packageName, site } from "@/lib/site/site";

export const metadata = pageMetadata({
  title: "Colophon",
  description: `Who and what made ${site.name}: the design, the code, the typefaces and the sound research.`,
  path: "/colophon",
});

export default function Colophon() {
  return (
    <TextPage
      path="/colophon"
      title="Colophon"
      about={
        <>
          {site.name} is a place to design UI sounds, and{" "}
          <To href={`https://www.npmjs.com/package/${packageName}`}>
            a package
          </To>{" "}
          that plays them in your app.
        </>
      }
    >
      <LinkPreviews className="flex flex-col gap-14">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="Made by">
            <To href="https://x.com/maybepratik" preview="pratik">
              {author.name}
            </To>
          </Entry>
          <Entry label="Designed in">
            <To href="https://paper.design" preview="paper">
              Paper
            </To>
          </Entry>
          <Entry label="Built with">
            <To href="https://nextjs.org" preview="next">
              Next.js
            </To>{" "}
            and{" "}
            <To href="https://tailwindcss.com" preview="tailwind">
              Tailwind CSS
            </To>
          </Entry>
          <Entry label="Hosted on">
            <To href="https://vercel.com" preview="vercel">
              Vercel
            </To>
          </Entry>
          <Entry label="Typefaces">
            <To href="https://allo.joshpuckett.me" preview="allo">
              Allo
            </To>{" "}
            by{" "}
            <To href="https://x.com/joshpuckett" preview="josh">
              Josh Puckett
            </To>
            <span className="mt-3.5 block">
              <To href="https://vercel.com/font" preview="geist">
                Geist Mono
              </To>{" "}
              for code
            </span>
          </Entry>
          <Entry label="Icons">
            <To href="https://iconists.co/central" preview="central">
              Central Icons
            </To>
          </Entry>
          <Entry label="Licence">MIT</Entry>
        </dl>

        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-title">The sounds</h2>
            <p className="text-body text-pretty">
              Wood, glass, metal, steel and plastic ring the way real things
              were measured to, thanks to this work.
            </p>
          </div>
          <dl className="flex flex-col gap-3.5 text-body">
            <Entry label="Bars, glass and steel">
              <To
                href="https://csound.com/manual/misc/modalfreq/"
                preview="csound"
              >
                Modal frequency ratios
              </To>{" "}
              in the Csound manual
            </Entry>
            <Entry label="Metal">
              <To href="https://arxiv.org/abs/1004.0491" preview="handbell">
                Measurements of a handbell
              </To>{" "}
              by Cha, Buschert and King
            </Entry>
            <Entry label="How they fade">
              <To
                href="https://www.cs.ubc.ca/labs/lci/papers/docs2000/pai-KlaPai00.pdf"
                preview="klatzky"
              >
                Perception of material from contact sounds
              </To>{" "}
              by Klatzky, Pai and Krotkov
            </Entry>
            <Entry label="Bubbles">
              <To
                href="http://gamma.cs.unc.edu/SoundingLiquids/"
                preview="liquids"
              >
                Sounding liquids
              </To>{" "}
              by Moss, Yeh, Hong, Lin and Manocha
            </Entry>
            <Entry label="How things touch">
              <To
                href="https://www.cs.mcgill.ca/~kry/pubs/foleyautomatic/foleyautomatic.pdf"
                preview="foley"
              >
                FoleyAutomatic
              </To>{" "}
              by van den Doel, Kry and Pai
            </Entry>
            <Entry label="Timing of a key">
              <To
                href="https://web.eecs.umich.edu/~genkin/teaching/fall2019/EECS598-12_files/kbdacoustic.pdf"
                preview="keystrokes"
              >
                Keyboard acoustic emanations
              </To>{" "}
              by Asonov and Agrawal
            </Entry>
            <Entry label="Clear switches">
              <To
                href="https://www.jstage.jst.go.jp/article/jamdsm/16/5/16_2022jamdsm0053/_article/-char/en"
                preview="switches"
              >
                Intelligible operating sound
              </To>{" "}
              by Miyairi and others
            </Entry>
            <Entry label="Keycaps">
              <To
                href="https://koreascience.or.kr/article/JAKO200520828254854.page"
                preview="plastic"
              >
                Damping properties of plastic
              </To>{" "}
              by Shin and others
            </Entry>
          </dl>
        </section>
      </LinkPreviews>
    </TextPage>
  );
}
