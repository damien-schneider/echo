import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, Prose } from "@/components/site/page-shell";
import { inlineLinkRecipe } from "@/components/ui/interactive";
import { H2, P } from "@/components/ui/typography";
import { pageHead } from "@/features/seo/page-head";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () =>
    pageHead({
      description: "The terms for using Echo and this website.",
      path: "/terms",
      title: "Terms of service · Echo",
    }),
});

function TermsPage() {
  return (
    <PageShell meta="Last updated December 27, 2026" title="Terms of service">
      <Prose>
        <H2>1. Acceptance of terms</H2>
        <P>
          By downloading, installing, or using Echo, you agree to be bound by
          these terms of service. If you do not agree to these terms, please do
          not use the application.
        </P>

        <H2>2. License</H2>
        <P>
          Echo is open-source software licensed under the MIT License. You are
          free to use, modify, and distribute the software in accordance with
          the terms of the license.
        </P>

        <H2>3. Disclaimer of warranty</H2>
        <P variant="legal">
          THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
          EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
          MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
          IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
          CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
          TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
          SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
        </P>

        <H2>4. Limitation of liability</H2>
        <P>
          In no event shall Echo or its contributors be liable for any direct,
          indirect, incidental, special, exemplary, or consequential damages
          (including, but not limited to, procurement of substitute goods or
          services; loss of use, data, or profits; or business interruption)
          however caused and on any theory of liability, whether in contract,
          strict liability, or tort (including negligence or otherwise) arising
          in any way out of the use of this software, even if advised of the
          possibility of such damage.
        </P>

        <H2>5. Your rights as a consumer</H2>
        <P>
          Sections 3 and 4 apply only as far as the law allows. They do not take
          away the rights you have as a consumer.
        </P>

        <H2>6. Publisher</H2>
        <P>
          The{" "}
          <Link className={inlineLinkRecipe} to="/legal">
            legal notice
          </Link>{" "}
          says who publishes Echo and this website.
        </P>
      </Prose>
    </PageShell>
  );
}
