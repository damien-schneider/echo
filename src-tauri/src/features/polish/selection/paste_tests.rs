use super::test_support::{fixture_with_options, FixtureOptions};
use super::*;

#[tokio::test(start_paused = true)]
async fn an_app_slow_to_paste_still_gets_the_polished_text() {
    let fixture = fixture_with_options(FixtureOptions {
        paste_delay: Some(Duration::from_millis(500)),
        ..FixtureOptions::default()
    });
    let copied_before = fixture.clipboard.current();
    let generation = fixture.cancellation.begin();

    let outcome = fixture
        .run(SelectionMode::ReplaceSelection, generation)
        .await
        .unwrap();

    assert_eq!(outcome, PolishOutcome::Replaced);
    assert_eq!(
        fixture.pasted_text.lock().unwrap().as_deref(),
        Some("This is wrong.")
    );
    assert_eq!(fixture.clipboard.current(), copied_before);
}

#[tokio::test(start_paused = true)]
async fn an_app_that_ignores_the_paste_keys_leaves_the_polished_text_copied() {
    let fixture = fixture_with_options(FixtureOptions {
        paste_delay: None,
        ..FixtureOptions::default()
    });
    let generation = fixture.cancellation.begin();

    let outcome = fixture
        .run(SelectionMode::ReplaceSelection, generation)
        .await
        .unwrap();

    assert_eq!(outcome, PolishOutcome::Copied);
    assert_eq!(fixture.clipboard.read_text().unwrap(), "This is wrong.");
}

#[tokio::test(start_paused = true)]
async fn what_the_person_copies_right_after_the_paste_is_left_alone() {
    let fixture = fixture_with_options(FixtureOptions::default());
    let generation = fixture.cancellation.begin();

    let copies_something_else = async {
        tokio::time::sleep(Duration::from_millis(100)).await;
        fixture.clipboard.write_text("copied since").unwrap();
    };
    let (outcome, ()) = tokio::join!(
        fixture.run(SelectionMode::ReplaceSelection, generation),
        copies_something_else
    );

    assert_eq!(outcome.unwrap(), PolishOutcome::Replaced);
    assert_eq!(fixture.clipboard.read_text().unwrap(), "copied since");
}
