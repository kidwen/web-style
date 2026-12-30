import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { animationFrameScheduler, asyncScheduler, ReplaySubject, SchedulerAction, Subject, Subscription, takeUntil } from 'rxjs';
import { HighlightAuto } from 'ngx-highlightjs';
import { HighlightLineNumbers } from 'ngx-highlightjs/line-numbers';
import { JsonPipe } from '@angular/common';
import { code } from './rxjs.code';

// 保存动画操作的真实 DOM，供组件外的 addHeight 回调使用。
// 这是模块级变量，同一模块中的多个组件实例会共享它。
let div: HTMLDivElement | null = null;

@Component({
    selector: 'style-rxjs',
    templateUrl: './rxjs.component.html',
    styleUrls: ['./rxjs.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        HighlightAuto,
        HighlightLineNumbers,
        JsonPipe,
    ],
})
export class RxjsComponent implements OnInit, OnDestroy {
    // 查找模板中带 #animal 引用的元素。static: true 使查询结果在 ngOnInit 前可用，
    // 适用于初始化时就存在、不会由条件渲染动态添加的元素。
    @ViewChild('animal', { static: true })
    public animalDiv?: ElementRef; public divContent?: string;

    // 供模板中的代码高亮组件展示示例源码。
    public code = code;

    // 分别保存两个订阅者收到的消息，便于在页面上比较回放结果。
    public sub1: Array<string> = new Array<string>();

    public sub2: Array<string> = new Array<string>();

    // 调度返回的 Subscription 是取消任务的句柄，不是任务发出的数据。
    public sub$?: Subscription;

    // 保存动画任务的取消句柄，在组件销毁时停止后续帧的调度。
    public animal$?: Subscription;

    // ReplaySubject 同时可以接收 next() 和被订阅。参数 2 表示只保留最近两条消息：
    // 新订阅者先同步收到这两条历史消息，再接收订阅后产生的新消息。
    public data$: ReplaySubject<string> = new ReplaySubject<string>(2);

    // 只传递销毁信号，不携带业务数据；与 takeUntil 配合结束组件内的订阅。
    public onDestroy$ = new Subject<void>();

    /** 初始化 DOM 动画，并演示先发送数据、后订阅时 ReplaySubject 如何回放。 */
    public ngOnInit(): void {
        if (this.animalDiv) {
            div = this.animalDiv.nativeElement as HTMLDivElement;
        }
        // schedule(work, delay, state)：回调、延迟毫秒数、传给回调的初始状态。
        // animationFrameScheduler 在延迟为 0 时利用浏览器的下一次动画帧执行任务。
        // 显式指定 number，使状态可以从 0 递增，而不是被推断为字面量类型 0。
        this.animal$ = animationFrameScheduler.schedule<number>(addHeight, 0, 0);

        // 此时还没有订阅者。发送三条后，缓冲区只剩 data 2 和 data 3。
        this.data$.next('data 1');
        this.data$.next('data 2');
        this.data$.next('data 3');

        // subscribe 建立订阅时立即回放 data 2、data 3，next 负责处理每条消息。
        // takeUntil 在 onDestroy$ 发出值时结束订阅；仅 complete() 不会触发它。
        this.data$.pipe(takeUntil(this.onDestroy$)).subscribe({
            next: data => {
                this.sub1.push(`Subscribe 1: ${data}`);
            },
        });

        // 第二个订阅者有自己的接收过程，同样收到最近两条历史消息。
        this.data$.pipe(takeUntil(this.onDestroy$)).subscribe({
            next: data => {
                this.sub2.push(`Subscribe 2: ${data}`);
            },
        });

        // 独立的控制台示例：缓冲区容量为 3，每次 next 都会把最旧的多余值移出。
        // 这些演示订阅没有接入 takeUntil；它们只处理下面同步发送的数值。
        const subject = new ReplaySubject(3);

        subject.next(1);
        subject.next(2);
        subject.next(3);
        subject.next(4);
        // 订阅者 1：先回放 2、3、4，随后实时收到 5、6、7。
        subject.subscribe(value => console.log(`Received by Subscriber 1: ${ value }`));
        subject.next(5);
        // 订阅者 2：先回放 3、4、5，随后实时收到 6、7。
        subject.subscribe(value => console.log(`Received by Subscriber 2: ${ value }`));
        subject.next(6);
        // 订阅者 3：先回放 4、5、6，随后实时收到 7。
        subject.subscribe(value => console.log(`Received by Subscriber 3: ${ value }`));
        subject.next(7);
    }

    /** 启动一个不断递增状态的异步任务；重复调用时先取消上一轮，避免并行运行。 */
    public getI(): void {
        console.clear();
        if (this.sub$) {
            this.sub$.unsubscribe();
        }
        // 首次约 100ms 后调用 task，初始状态是 0；后续间隔由 task 自己设置。
        // asyncScheduler 使用定时器调度，实际执行时间还受事件循环影响。
        this.sub$ = asyncScheduler.schedule<number>(task, 100, 0);
    }

    /** 组件离开页面时结束数据订阅，并取消定时任务和动画任务。 */
    public ngOnDestroy(): void {
        // 必须先 next()，让 takeUntil 收到信号；再 complete() 结束销毁信号流。
        this.onDestroy$.next();
        this.onDestroy$.complete();
        console.clear();
        // unsubscribe 会取消尚未执行的调度，阻止回调继续自行安排下一次执行。
        if (this.sub$) {
            this.sub$.unsubscribe();
        }
        if (this.animal$) {
            this.animal$.unsubscribe();
        }
    }

}

/**
 * 调度器执行回调时，将 this 绑定到当前 SchedulerAction，而不是组件实例。
 * TypeScript 的 this 参数只声明类型，不是实际传入的第一个参数。
 * RxJS 的回调签名允许状态为 undefined，因此用默认值 0 兼容该签名，
 * 同时保证函数内部的 state 始终是 number。这里不能改成捕获外部 this 的箭头函数。
 */
function task(this: SchedulerAction<number>, state: number = 0): void {
    // eslint-disable-next-line no-invalid-this
    // 复用当前 Action，约 1000ms 后再次执行，状态依次为 1、2、3……。
    // 当前示例仅更新调度状态，没有把状态输出到控制台或页面。
    this.schedule(state + 1, 1000);
}

/** 每帧增加高度，演示在同一个动画 Action 上持续调度，直到达到停止条件。 */
function addHeight(this: SchedulerAction<number>, height: number = 0): void {
    // 超过 300 后直接返回，不再 schedule，动画自然结束。
    if (height > 300) {
        return;
    }
    if (div) {
        // 直接更新 DOM 样式，不依赖 Angular 模板绑定或变更检测。
        div.style.height = `${height}px`;
        // eslint-disable-next-line no-invalid-this
        // 省略延迟时默认为 0，下一次动画帧继续执行，高度每次增加 0.1px。
        // 这是按帧累加的动画，总时长会随屏幕刷新率和浏览器调度情况变化。
        this.schedule(height + 0.1);
    }
}
