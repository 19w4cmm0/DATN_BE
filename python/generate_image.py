from diffusers import StableDiffusionPipeline, DPMSolverMultistepScheduler, EulerDiscreteScheduler
import torch, sys, argparse, os

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--steps", type=int, default=25)          # 20–30 là hợp lý trên CPU
    parser.add_argument("--guidance", type=float, default=7.5)    # 5–8
    parser.add_argument("--width", type=int, default=512)
    parser.add_argument("--height", type=int, default=512)
    parser.add_argument("--scheduler", choices=["dpm","euler"], default="dpm")
    args = parser.parse_args()

    # Giới hạn luồng CPU để ổn định (tuỳ CPU bạn có thể tăng)
    torch.set_num_threads(max(1, os.cpu_count() // 2))

    model_id = "runwayml/stable-diffusion-v1-5"
    pipe = StableDiffusionPipeline.from_pretrained(model_id, torch_dtype=torch.float32)

    # Dùng scheduler nhanh cho CPU
    if args.scheduler == "dpm":
        pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
    else:
        pipe.scheduler = EulerDiscreteScheduler.from_config(pipe.scheduler.config)

    device = "cpu"
    pipe = pipe.to(device)

    # Tối ưu RAM cho CPU
    pipe.enable_attention_slicing()
    pipe.enable_vae_slicing()

    image = pipe(
        prompt=args.prompt,
        num_inference_steps=args.steps,
        guidance_scale=args.guidance,
        width=args.width,
        height=args.height
    ).images[0]

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    image.save(args.out)

if __name__ == "__main__":
    main()
