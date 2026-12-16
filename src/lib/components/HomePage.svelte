<script>
  import TextScroll from './TextScroll.svelte'
  import BackgroundGlow from './BackgroundGlow.svelte'

  // const mediaObj = {
  //   thumbnailUrl: "",
  //   title: "",
  //   mediaUrl: ""
  // }
</script>

<div class="w-[1440px] h-screen flex flex-col justify-end items-center p-5">
  <div class="HomePage flex flex-col items-center justify-end">
    <TextScroll />

    <div class="heroImage w-full h-full flex justify-end items-center mb-[62px]">
      <BackgroundGlow />
      <img class="z-[10]" src="/images/heroimagekinge.png" alt="King E" width="380" height="380" />
    </div>

    <div class="ctaDiscoverButton z-[10] flex flex-col items-center justify-items-end mb-[62px]">
      <button class="rounded-full h-[60px] w-[250px] bg-white text-black text-lg">
        discover my work
      </button>
    </div>
  </div>
</div>
