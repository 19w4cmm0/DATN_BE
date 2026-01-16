import sys
from moviepy.editor import ImageClip, concatenate_videoclips, AudioFileClip

def generate_video(audio_path, image_paths, output_path):
    # Load audio
    audio = AudioFileClip(audio_path)
    duration = audio.duration

    # Mỗi ảnh hiển thị = tổng thời gian / số ảnh
    clips = [ImageClip(img).set_duration(duration / len(image_paths)) for img in image_paths]

    # Ghép ảnh + thêm audio
    video = concatenate_videoclips(clips, method="compose").set_audio(audio)

    # Xuất video
    video.write_videofile(output_path, fps=24, codec="libx264", audio_codec="aac")

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: generate_video.py <audio_path> <image_paths_comma_sep> <output_path>")
        sys.exit(1)

    audio_path = sys.argv[1]
    image_paths = sys.argv[2].split(",")
    output_path = sys.argv[3]

    generate_video(audio_path, image_paths, output_path)
