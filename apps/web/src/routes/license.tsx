import { createFileRoute } from "@tanstack/react-router";
import { PageShell, Prose } from "@/components/site/page-shell";
import { P } from "@/components/ui/typography";

export const Route = createFileRoute("/license")({
  component: LicensePage,
  head: () => ({
    meta: [
      { title: "MIT License — Echo Speech-to-Text" },
      {
        content:
          "Echo is released under the MIT License — free to use, modify, and distribute.",
        name: "description",
      },
      { content: "noindex, follow", name: "robots" },
    ],
  }),
});

function LicensePage() {
  return (
    <PageShell meta="Copyright (c) 2025 Damien Schneider" title="MIT License">
      <Prose>
        <P>
          Permission is hereby granted, free of charge, to any person obtaining
          a copy of this software and associated documentation files (the
          "Software"), to deal in the Software without restriction, including
          without limitation the rights to use, copy, modify, merge, publish,
          distribute, sublicense, and/or sell copies of the Software, and to
          permit persons to whom the Software is furnished to do so, subject to
          the following conditions:
        </P>

        <P>
          The above copyright notice and this permission notice shall be
          included in all copies or substantial portions of the Software.
        </P>

        <P className="font-mono text-[12.5px] uppercase leading-[1.7]">
          THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
          EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
          MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
          IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
          CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
          TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
          SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
        </P>
      </Prose>
    </PageShell>
  );
}
