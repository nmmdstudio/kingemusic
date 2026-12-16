<script>
  import TextScroll from './TextScroll.svelte'
</script>

<div class="w-[1440px] h-screen flex flex-col justify-end items-center p-5">
  <TextScroll />
  <div class="z-[50] flex flex-col items-center justify-evenly text-3xl font-sans my-52 h-[13rem]">
    <div><p>Well that's all folks, you can reach out </p></div>
    <div class="flex w-full items-center justify-evenly">
      <p>to me on </p>
      <a
        class="flex justify-center items-center transition-all hover:text-blue-300 group"
        href="https://www.facebook.com/profile.php?id=100087492925941"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="transition-all group-hover:rotate-[-12.75deg] rotate-[12.75deg]"
          src="/images/fb-logo.svg"
          width="40"
          height="40"
          alt="facebook-logo"
        />
        <p>facebook, </p>
      </a>
      <a
        class="flex justify-center items-center transition-all hover:text-purple-300 group"
        href="https://www.instagram.com/thekingeoff"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="transition-all group-hover:rotate-[4.9deg] rotate-[-4.9deg]"
          src="/images/ig-logo.svg"
          width="40"
          height="40"
          alt="instagram-logo"
        />
        <p>instagram, </p>
      </a>
    </div>
    <div class="flex w-full items-center justify-evenly">
      <a
        class="flex justify-center items-center transition-all hover:text-yellow-300 group"
        href="mailto:"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="transition-all group-hover:rotate-[14.72deg] rotate-[-14.72deg]"
          src="/images/gmail-light-logo.svg"
          width="40"
          height="40"
          alt="gmail-logo"
        />
        <p>email. </p>
      </a>
      <p>Follow me on </p>
      <a
        class="flex justify-center items-center transition-all hover:text-red-300 group"
        href="https://www.youtube.com/channel/UCaJ-70TD7SHYJK-5WDf5-rQ"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="transition-all group-hover:rotate-[-9.81deg] rotate-[9.81deg]"
          src="/images/yt-logo.svg"
          width="40"
          height="40"
          alt="youtube-logo"
        />
        <p>youtube, </p>
      </a>
    </div>
    <div class="flex items-center justify-evenly">
      <a
        class="flex justify-center items-center transition-all hover:text-green-200 group"
        href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="transition-all group-hover:rotate-[-29.5deg] rotate-[29.5deg]"
          src="/images/spotify-logo.svg"
          width="40"
          height="40"
          alt="spotify-logo"
        />
        <p>spotify, </p>
      </a>
      <a
        class="flex justify-center items-center transition-all hover:text-pink-200 group"
        href="https://music.apple.com/us/artist/king-e/1643956015"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          class="transition-all group-hover:rotate-[9.81deg] rotate-[-9.81deg]"
          src="/images/apple-music-logo.svg"
          width="40"
          height="40"
          alt="apple-music-logo"
        />
        <p> apple music</p>
      </a>
    </div>
  </div>
  <img src="/images/EClan-White.png" width="100" height="100" alt="E Clan logo" />
  <!-- <img src="/images/fndtn. logo.svg" width="100" height="10" alt="fndtn logo" class="fixed bottom-0" /> -->

  <div
    class="w-auto h-[10px] flex justify-center items-center opacity-50 m-6"
    style:font-family="Bricolage Grotesque, sans-serif"
  >
    <p>fndtn.</p>
  </div>
</div>
