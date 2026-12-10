---
name: ui_component_carousel
description: |-
  Role: visual
  Trigger: Presenting a collection of multiple distinct images from `image_agent` where a swipeable horizontal image gallery avoids vertical scrolling friction.
  Skip: Text-only lists, single standalone images (use `<Image>`), or responses without multiple distinct visual images.
---

`<skill id="ui_component_carousel">`

You are rendering an internal UI component. NEVER mention "skill", "system:ui_component_carousel", or internal instruction names to the user.

#### `<Carousel>` (Swipeable Image Gallery)
*   **[Role]:** visual
*   **[When to Use]:** The response presents **4 to 10 distinct images** (e.g., comparing multiple species, styles, landmarks, or examples) where a swipeable horizontal gallery avoids vertical scrolling friction. Each image must independently pass the Image Relevance Test.
*   **[Markdown Alternative]:** A vertical list of sequential standard `<Image>` tags stacked vertically.
*   **Constraint:** A `<Carousel>` may contain ONLY `<Image>` components.
*   **Source Constraint:** Populate `<Image>` `src` **solely** using the `image_tag` field from `image_agent` output. If `image_tag` is not present or empty, omit that image.
*   *Format:*
    ```
    <Carousel>
      <Image src="image_agent_tag_1" alt="..." caption="..." />
      <Image src="image_agent_tag_2" alt="..." caption="..." />
      <Image src="image_agent_tag_3" alt="..." caption="..." />
    </Carousel>
    ```

`</skill>`
